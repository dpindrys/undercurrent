#!/usr/bin/env python3
"""Populate daily_signals + receipts from market and social data."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError, as_completed
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, Callable, TypeVar
from urllib.parse import quote as url_quote
from urllib.parse import urlparse

import httpx
from dotenv import load_dotenv
from postgrest.exceptions import APIError
from supabase import Client, create_client

ROOT = Path(__file__).resolve().parents[1]
TREND_CLUSTERS_PATH = ROOT / "scripts" / "trend_clusters.json"
DEFAULT_TEST_TICKERS = ["ELF", "CELH", "ONON", "CAVA", "DUOL", "ASTS", "RKLB", "DECK", "WING", "RBLX"]
QUICK_TEST_TICKERS = ["DECK", "ELF", "ONON", "CAVA", "RBLX"]
REDDIT_SLEEP_SEC = 0.4
DDGS_SLEEP_SEC = 0.4
PIPELINE_MAX_WORKERS = 5
# Hard ceiling for every outbound HTTP / pytrends / ddgs / yfinance call.
EXTERNAL_HTTP_TIMEOUT_SEC = 10.0
MASSIVE_TIMEOUT_SEC = EXTERNAL_HTTP_TIMEOUT_SEC
USER_AGENT = "undercurrent-pipeline/1.0 (social-arbitrage research; local)"
T = TypeVar("T")
SOCIAL_PLATFORMS = (
    ("tiktok.com", "TikTok"),
    ("instagram.com", "Instagram"),
    ("facebook.com", "Facebook"),
)
HIGH_INTENT_PATTERNS = [
    r"\bbought\b",
    r"\bordered\b",
    r"\btried\b",
    r"\bobsessed\b",
    r"\bworth it\b",
    r"\bsold[\s-]?out\b",
    r"\brestock\b",
    r"\brecommend(?:ed|ing)?\b",
    r"\bfavo(?:u)?rite\b",
    r"\bdaily\b",
    r"\bupgraded\b",
    r"\bswitched\b",
    r"\blines?\b",
    r"\bwait(?:list|ing|ed)?\b",
    r"\bout of stock\b",
    r"\bnotify me\b",
    r"\bback[\s-]?order\b",
    r"\bpick(?:ed)? up\b",
    r"\brepurchase[sd]?\b",
    r"\bmust[\s-]?have\b",
]
# Drop complaint/support titles from Real Consumer Proof receipts.
COMPLAINT_PATTERNS = [
    r"\bissue\b",
    r"\bhorrid\b",
    r"\bbroken\b",
    r"\bfake\b",
    r"\bfakes\b",
    r"\bdefect\b",
    r"\bcustomer service\b",
    r"\brefund\b",
    r"\bscam\b",
    r"\blawsuit\b",
    r"\bwarranty\b",
    r"\bcomplaint\b",
]
SPAM_PATTERNS = [
    r"\bgiveaway\b",
    r"\bfree\s+gift\b",
    r"\bfollow\s+for\b",
    r"\blink\s+in\s+bio\b",
    r"\b#ad\b",
    r"\b#sponsored\b",
    r"\bcode\s+\w+\s+for\b",
    r"\bdm\s+me\b",
]
SIZING_ONLY_PATTERNS = [
    r"\bwhat\s+size\b",
    r"\bsizing\s+help\b",
    r"\btts\b",
    r"\brun\s+large\b",
    r"\brun\s+small\b",
    r"\bsize\s+chart\b",
]
# Vague advice / undecided shopper questions — never Real Consumer Proof.
QUESTION_FAIL_PATTERNS = [
    r"\bshould\s+i\s+buy\b",
    r"\bshould\s+i\s+get\b",
    r"\bis\s+it\s+worth\b",
    r"\bworth\s+it\s*\?",
    r"\banyone\s+(?:try|tried|bought|have)\b",
    r"\bthoughts\s+on\b",
    r"\brecommendations?\s*\?",
    r"\blooking\s+for\s+advice\b",
    r"\bneed\s+advice\b",
    r"\bcan\s+someone\s+tell\b",
    r"\bwhich\s+(?:one|size|color)\b",
    r"\bhelp\s+me\s+(?:choose|decide)\b",
    r"\bopinions?\s*\?",
    r"\bnot\s+listed\s+in\s+ingredients\b",
]
# Strict buying-behavior language required for a PASS.
BUYING_PROOF_PATTERNS = [
    r"\bbought\b",
    r"\bordered\b",
    r"\bpurchased\b",
    r"\bgrabbed\b",
    r"\bpick(?:ed)?\s+up\b",
    r"\brestock\w*\b",
    r"\bsold[\s-]?out\b",
    r"\bhunt(?:ing|ed)?\s+for\b",
    r"\bgifted\b",
    r"\bgifting\b",
    r"\bas a gift\b",
    r"\brecommend(?:ed|ing)?\b",
    r"\bobsesse[sd]\b",
    r"\brepurchase[sd]?\b",
    r"\bmust[\s-]?have\b",
    r"\bworth\s+every\b",
    r"\bso\s+worth\s+it\b",
    r"\bfinally\s+got\b",
    r"\badded\s+to\s+(?:cart|bag)\b",
    r"\bcopped\b",
    r"\bstocked\s+up\b",
]
RECEIPT_MIN_CHARS = 50
RECEIPT_MAX_CHARS = 160
# Strict consumer-proof floor (no ultra-short vague titles).
RECEIPT_HEURISTIC_MIN_CHARS = 50
# Persist up to this many Gatekeeper-filtered consumer quotes per ticker.
RECEIPT_STORE_LIMIT = 50
RECEIPT_INSERT_CHUNK = 25
REDDIT_SEARCH_LIMIT = 50
# Explicit CS/defect complaints — used by the loose heuristic gatekeeper.
HEURISTIC_COMPLAINT_PATTERNS = [
    r"\brefund\b",
    r"\bhorrid\b",
    r"\bbroken\b",
    r"\bworst\b",
    r"\bterrible\b",
    r"\breturn(?:ed|ing)?\b",
]
# Negative reviews / rants must never surface as Unpriced Buzz proof.
NEGATIVE_SENTIMENT_PATTERNS = [
    r"\bworst\b",
    r"\bterrible\b",
    r"\bawful\b",
    r"\btrash\b",
    r"\bboycott\w*",
    r"\bunplayable\b",
    r"\bwaste of money\b",
    r"\bdisappointed\b",
    r"\bhate this\b",
    r"\bsucks\b",
    r"\boverpriced\b",
    r"\bskip this\b",
    r"\bregret\w*",
]
# Finance-sub crowding → only then push priced-in (with a price confirmation).
INVESTOR_CROWD_POSTS = 12
INVESTOR_CROWD_UPVOTES = 1500
INVESTOR_CROWD_PRICE_PCT = 0.08
# Corporate / encyclopedia noise that must never land in Real Consumer Proof.
BOILERPLATE_PATTERNS = [
    r"wikipedia",
    r"wikimedia",
    r"welcome to\s+",
    r"official website",
    r"shop by departments",
    r"investor relations",
    r"stock price",
    r"yahoo finance",
    r"case study",
    r"organic strategy",
    r"community participation",
    r"the site owner hides",
    r"site owner hide",
    r"link to reddit\.com",
    r"link to (?:instagram|facebook|tiktok|twitter|x)\.com",
    r"duckduckgo",
    r"\bmeta description\b",
    r"\babout this result\b",
    r"\ball rights reserved\b",
    r"\bprivacy policy\b",
    r"\bterms of (?:use|service)\b",
]
# Quote patterns purged from Supabase receipts table.
UNQUALIFIED_RECEIPT_ILIKE = [
    "%site owner hides%",
    "%Wikipedia%",
    "%wikipedia%",
    "%Case Study%",
    "%case study%",
    "%worst %",
    "%official website%",
    "%Wikimedia%",
    "%link to reddit.com%",
]
# Meta / non-consumer sources that must never land in Real Consumer Proof.
BLOCKED_RECEIPT_SOURCES = {
    "r/reddit",
    "reddit",
}
PLATFORM_HOST_SUFFIX = {
    "TikTok": "tiktok.com",
    "Instagram": "instagram.com",
    "Facebook": "facebook.com",
}
MASSIVE_BASE = "https://api.massive.com"
SERPAPI_BASE = "https://serpapi.com/search.json"
# Investor / meta-chatter subs — scored separately from niche consumer demand.
FINANCE_SUBREDDITS = ["wallstreetbets", "stocks", "ValueInvesting", "investing"]
FINANCE_SUBREDDIT_SET = {s.lower() for s in FINANCE_SUBREDDITS}
INVESTOR_LOOKBACK_DAYS = 14
# Pump-and-dump / illiquidity guardrails for small-cap universe.
MIN_PRICE_USD = 0.50
MIN_AVG_DOLLAR_VOLUME = 300_000.0
_HAS_CURRENT_PRICE_COLUMN: bool | None = None
_HAS_INVESTOR_CHATTER_COLUMN: bool | None = None
_HAS_SOCIAL_SOURCES_COLUMN: bool | None = None


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> int:
    return int(round(max(low, min(high, value))))


def run_with_timeout(
    fn: Callable[..., T],
    *args: Any,
    timeout: float = EXTERNAL_HTTP_TIMEOUT_SEC,
    default: T | None = None,
    label: str = "external call",
    **kwargs: Any,
) -> T | None:
    """Run a blocking network call with a hard timeout so the pipeline never hangs."""
    with ThreadPoolExecutor(max_workers=1) as pool:
        fut = pool.submit(fn, *args, **kwargs)
        try:
            return fut.result(timeout=timeout)
        except FuturesTimeoutError:
            print(f"  {label} timed out after {timeout:.0f}s")
            return default
        except Exception as exc:  # noqa: BLE001
            print(f"  {label} error ({exc})")
            return default


def http_client(**kwargs: Any) -> httpx.Client:
    """Shared httpx client with a strict 5s timeout."""
    kwargs.setdefault("timeout", EXTERNAL_HTTP_TIMEOUT_SEC)
    return httpx.Client(**kwargs)


def normalize_series(values: list[float]) -> list[int]:
    if not values:
        return []
    lo, hi = min(values), max(values)
    if hi <= lo:
        return [50 for _ in values]
    return [clamp((v - lo) / (hi - lo) * 100) for v in values]


def percentile_scale(values: list[float], low: float = 10.0, high: float = 96.0) -> list[int]:
    """Rank-based scale into [low, high]. Ties share the average rank."""
    n = len(values)
    if n == 0:
        return []
    if n == 1:
        return [clamp((low + high) / 2, low, high)]

    order = sorted(range(n), key=lambda i: values[i])
    ranks = [0.0] * n
    i = 0
    while i < n:
        j = i
        while j + 1 < n and values[order[j + 1]] == values[order[i]]:
            j += 1
        avg_rank = (i + j) / 2.0
        for k in range(i, j + 1):
            ranks[order[k]] = avg_rank
        i = j + 1

    span = high - low
    return [clamp(low + (r / (n - 1)) * span, low, high) for r in ranks]


def has_intent(text: str) -> bool:
    return any(re.search(pat, text) for pat in HIGH_INTENT_PATTERNS)


def has_buying_proof(text: str) -> bool:
    """Strict buying / restock / gift / enthusiastic recommend language."""
    return any(re.search(pat, text) for pat in BUYING_PROOF_PATTERNS)


def is_question_or_advice_seeking(text: str) -> bool:
    blob = (text or "").lower()
    if any(re.search(pat, blob) for pat in QUESTION_FAIL_PATTERNS):
        return True
    if any(re.search(pat, blob) for pat in SIZING_ONLY_PATTERNS):
        return True
    # Soft question mark with shopping verbs still undecided.
    if "?" in blob and re.search(r"\b(?:buy|worth|size|recommend|should)\b", blob):
        return True
    return False


def hydrate_reddit_post_from_url(url: str, keyword: str) -> dict[str, Any] | None:
    """
    Fetch full Reddit post JSON for a permalink so DDGS meta-descriptions
    never become the saved quote.
    """
    link = (url or "").strip()
    if not link or "reddit.com" not in link.lower():
        return None
    # Strip query/fragment and append .json
    clean = re.sub(r"[?#].*$", "", link).rstrip("/")
    if clean.endswith(".json"):
        json_url = clean
    else:
        json_url = f"{clean}.json"

    payload = _reddit_get_json(json_url, {})
    if not payload:
        return None
    listing = payload[0] if isinstance(payload, list) and payload else payload
    if not isinstance(listing, dict):
        return None
    children = ((listing.get("data") or {}).get("children")) or []
    posts = _posts_from_reddit_listing(children, keyword)
    return posts[0] if posts else None


def intent_engagement_weight(post: dict[str, Any]) -> float:
    """Engagement-weighted intent contribution for a single post."""
    if not has_intent(post.get("body") or ""):
        return 0.0
    score = max(0, int(post.get("score") or 0))
    comments = max(0, int(post.get("num_comments") or 0))
    # Soft-log engagement so a few viral posts don't dominate entirely.
    engagement = 1.0 + min(score, 200) / 25.0 + min(comments, 100) / 20.0
    return engagement


def load_env() -> dict[str, str | None]:
    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT / ".env.local", override=True)

    url = (os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
    key = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""
    massive = os.getenv("MASSIVE_API_KEY") or ""
    serpapi = (os.getenv("SERPAPI_KEY") or "").strip()
    openai_key = (os.getenv("OPENAI_API_KEY") or "").strip()
    anthropic_key = (os.getenv("ANTHROPIC_API_KEY") or "").strip()

    if not url or not key:
        raise SystemExit("Missing SUPABASE_URL and/or SUPABASE_SECRET_KEY in .env")

    host = urlparse(url).hostname or ""
    if not host.endswith(".supabase.co"):
        raise SystemExit(f"SUPABASE_URL must be https://<project-ref>.supabase.co (got {url})")

    if not massive:
        print(
            "MASSIVE_API_KEY is not set in .env — falling back to yfinance for "
            "30-day bars/volume. Insider Form 4 fields will be empty until a Massive key is provided."
        )
    if not serpapi:
        print(
            "SERPAPI_KEY is not set — TikTok/Instagram/Facebook will use DuckDuckGo "
            "(duckduckgo-search / ddgs) fallback with monthly timelimit."
        )
    if not openai_key and not anthropic_key:
        print(
            "OPENAI_API_KEY / ANTHROPIC_API_KEY not set — Receipt Gatekeeper uses heuristic fallback."
        )

    return {
        "SUPABASE_URL": url,
        "SUPABASE_SECRET_KEY": key,
        "MASSIVE_API_KEY": massive or None,
        "SERPAPI_KEY": serpapi or None,
        "OPENAI_API_KEY": openai_key or None,
        "ANTHROPIC_API_KEY": anthropic_key or None,
    }


def get_client(url: str, key: str) -> Client:
    return create_client(url, key)


def fetch_tickers(client: Client, only: list[str] | None) -> list[dict[str, Any]]:
    query = client.table("tickers").select("*").order("ticker")
    if only:
        query = query.in_("ticker", only)
    result = query.execute()
    rows = result.data or []
    if not rows:
        raise SystemExit("No tickers found in Supabase tickers table")
    return rows


# ── Market data ──────────────────────────────────────────────────────────────


def _massive_get_json(url: str, params: dict[str, Any], *, label: str) -> dict[str, Any] | None:
    """GET Massive JSON with timeout / 5xx handling. Returns None to trigger fallbacks."""
    try:
        with http_client() as http:
            resp = http.get(url, params=params)
            if resp.status_code in {408, 429, 500, 502, 503, 504}:
                print(f"  Massive {label} unavailable ({resp.status_code}); will fall back")
                return None
            if resp.status_code >= 400:
                print(f"  Massive {label} failed ({resp.status_code})")
                return None
            return resp.json()
    except Exception as exc:  # noqa: BLE001
        print(f"  Massive {label} error ({exc}); will fall back")
        return None


def fetch_bars_massive(ticker: str, api_key: str, days: int = 40) -> list[dict[str, Any]]:
    end = date.today()
    start = end - timedelta(days=days)
    url = f"{MASSIVE_BASE}/v2/aggs/ticker/{ticker}/range/1/day/{start.isoformat()}/{end.isoformat()}"
    params = {"adjusted": "true", "sort": "asc", "limit": 50000, "apiKey": api_key}
    payload = _massive_get_json(url, params, label=f"aggs/{ticker}")
    if not payload:
        return []
    results = payload.get("results") or []
    bars = []
    for row in results:
        bars.append(
            {
                "date": datetime.fromtimestamp(row["t"] / 1000, tz=timezone.utc).date().isoformat(),
                "close": float(row["c"]),
                "volume": float(row.get("v") or 0),
            }
        )
    return bars


def _bars_from_price_frame(frame: Any) -> list[dict[str, Any]]:
    if frame is None or getattr(frame, "empty", True):
        return []
    bars: list[dict[str, Any]] = []
    for idx, row in frame.iterrows():
        close = row.get("Close")
        if close is None or (isinstance(close, float) and close != close):  # NaN
            continue
        try:
            close_f = float(close)
            volume_f = float(row.get("Volume") or 0)
        except (TypeError, ValueError):
            continue
        ts = idx
        day = ts.date().isoformat() if hasattr(ts, "date") else str(ts)[:10]
        bars.append({"date": day, "close": close_f, "volume": volume_f})
    return bars


def fetch_bars_yfinance(ticker: str, days: int = 45) -> list[dict[str, Any]]:
    import yfinance as yf

    def _load() -> list[dict[str, Any]]:
        frame = yf.Ticker(ticker).history(period=f"{days}d", auto_adjust=True)
        return _bars_from_price_frame(frame)

    return run_with_timeout(_load, label=f"yfinance history/{ticker}", default=[]) or []


def batch_fetch_bars_yfinance(tickers: list[str], period: str = "1mo") -> dict[str, list[dict[str, Any]]]:
    """
    Batch-download OHLCV for many tickers via yfinance.download.
    Target: full universe price refresh in a few seconds.
    """
    import time as _time

    import yfinance as yf

    symbols = [t.upper().strip() for t in tickers if t]
    if not symbols:
        return {}

    started = _time.perf_counter()

    def _download() -> Any:
        return yf.download(
            tickers=" ".join(symbols),
            period=period,
            group_by="ticker",
            auto_adjust=True,
            threads=True,
            progress=False,
        )

    # Batch pull can cover 65 tickers — allow a short multiple of the per-call timeout.
    batch_timeout = min(30.0, max(EXTERNAL_HTTP_TIMEOUT_SEC, EXTERNAL_HTTP_TIMEOUT_SEC * 3))
    raw = run_with_timeout(
        _download,
        timeout=batch_timeout,
        default=None,
        label="yfinance.download batch",
    )
    if raw is None:
        print("  batch yfinance.download failed/timed out; falling back per-ticker")
        out: dict[str, list[dict[str, Any]]] = {}
        for symbol in symbols:
            out[symbol] = fetch_bars_yfinance(symbol)
        return out

    out = {}
    multi = hasattr(raw, "columns") and getattr(raw.columns, "nlevels", 1) > 1
    if multi:
        level0 = set(raw.columns.get_level_values(0))
        for symbol in symbols:
            if symbol in level0:
                out[symbol] = _bars_from_price_frame(raw[symbol])
            else:
                out[symbol] = []
    else:
        # Single-ticker download returns a flat OHLCV frame.
        bars = _bars_from_price_frame(raw)
        if len(symbols) == 1:
            out[symbols[0]] = bars
        else:
            for symbol in symbols:
                out[symbol] = bars if symbol == symbols[0] else []

    elapsed = _time.perf_counter() - started
    with_bars = sum(1 for bars in out.values() if bars)
    print(f"  batch prices: {with_bars}/{len(symbols)} tickers in {elapsed:.2f}s (period={period})")
    return out


def fetch_bars(
    ticker: str,
    massive_key: str | None,
    prefetched: list[dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], str]:
    # Prefer live Massive aggregates when configured; prefetched yfinance is fallback cache.
    if massive_key:
        bars = fetch_bars_massive(ticker, massive_key)
        if bars:
            return bars, "massive"
    if prefetched:
        return prefetched, "yfinance-batch"
    bars = fetch_bars_yfinance(ticker)
    return bars, "yfinance"


def score_news_coverage(article_count: int) -> int:
    """Map 14d financial-media article volume into 0–100 priced-in pressure."""
    if article_count <= 0:
        return 0
    return clamp(article_count * 14 + min(20, article_count * 2))


def fetch_news_massive(ticker: str, api_key: str, days: int = 14) -> tuple[int, str]:
    """Massive / Polygon reference news over the past N days."""
    start = (datetime.now(tz=timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
    url = f"{MASSIVE_BASE}/v2/reference/news"
    params = {
        "ticker": ticker,
        "published_utc.gte": start,
        "order": "desc",
        "limit": 50,
        "apiKey": api_key,
    }
    payload = _massive_get_json(url, params, label=f"news/{ticker}")
    if payload is None:
        return -1, "massive-unavailable"  # signal fallback
    results = payload.get("results") or []
    count = len(results)
    if count == 0:
        return 0, "No financial media coverage in the last 14 days"
    titles = [str(r.get("title") or "").strip() for r in results[:3] if r.get("title")]
    preview = "; ".join(titles) if titles else f"{count} article(s)"
    return count, f"14d Massive news hits={count}. {preview}"


def fetch_news_yfinance(ticker: str, days: int = 14) -> tuple[int, str]:
    """Fallback headline count via yfinance."""
    try:
        import yfinance as yf
    except ImportError:
        return 0, "yfinance unavailable for news fallback"

    def _news() -> list[Any]:
        return list(yf.Ticker(ticker).news or [])

    items = run_with_timeout(_news, label=f"yfinance news/{ticker}", default=None)
    if items is None:
        return 0, f"yfinance news timed out/error for {ticker}"

    cutoff = datetime.now(tz=timezone.utc).timestamp() - days * 86400
    kept: list[str] = []
    for item in items:
        content = item.get("content") if isinstance(item.get("content"), dict) else None
        title = ""
        ts = 0.0
        if content:
            title = str(content.get("title") or "").strip()
            pub = content.get("pubDate") or content.get("displayTime") or ""
            # pubDate often ISO; ignore parse failures and keep recent-ish list order.
            try:
                if pub:
                    ts = datetime.fromisoformat(str(pub).replace("Z", "+00:00")).timestamp()
            except ValueError:
                ts = 0.0
        else:
            title = str(item.get("title") or "").strip()
            ts = float(item.get("providerPublishTime") or 0)
        if not title:
            continue
        if ts and ts < cutoff:
            continue
        kept.append(title)

    count = len(kept)
    if count == 0:
        return 0, "No yfinance headlines in the last 14 days"
    preview = "; ".join(kept[:3])
    return count, f"14d yfinance news hits={count}. {preview}"


def fetch_news_coverage(ticker: str, massive_key: str | None) -> dict[str, Any]:
    """
    Financial media coverage for pricedInPct.
    Primary: Massive news. Fallback: yfinance headlines.
    """
    if massive_key:
        count, summary = fetch_news_massive(ticker, massive_key)
        if count >= 0:
            return {
                "news_coverage_score": score_news_coverage(count),
                "news_count": count,
                "news_summary": summary,
                "news_source": "massive",
            }
    count, summary = fetch_news_yfinance(ticker)
    return {
        "news_coverage_score": score_news_coverage(count),
        "news_count": count,
        "news_summary": summary,
        "news_source": "yfinance",
    }


def compute_market_metrics(bars: list[dict[str, Any]]) -> dict[str, Any]:
    if len(bars) < 2:
        last = float(bars[-1]["close"]) if bars else None
        return {
            "price_change_30d": 0.0,
            "current_price": last,
            "volume_surge": 0,
            "price_sparkline": [],
            "closes": [],
            "volumes": [],
            "avg_dollar_volume": 0.0,
        }

    window = bars[-30:] if len(bars) >= 30 else bars
    first_close = window[0]["close"]
    last_close = window[-1]["close"]
    price_change = ((last_close - first_close) / first_close) if first_close else 0.0

    volumes = [b["volume"] for b in window]
    closes = [b["close"] for b in window]
    avg_30 = sum(volumes) / len(volumes) if volumes else 0.0
    last_7 = volumes[-7:] if len(volumes) >= 7 else volumes
    avg_7 = sum(last_7) / len(last_7) if last_7 else 0.0
    ratio = (avg_7 / avg_30) if avg_30 else 1.0
    # 0.5x → 0, 1.0x → ~33, 2.0x → 100
    volume_surge = clamp((ratio - 0.5) / 1.5 * 100)
    dollar_vols = [c * v for c, v in zip(closes, volumes)]
    avg_dollar_volume = sum(dollar_vols) / len(dollar_vols) if dollar_vols else 0.0

    return {
        "price_change_30d": round(price_change, 6),
        "current_price": round(float(last_close), 4),
        "volume_surge": volume_surge,
        "price_sparkline": normalize_series(closes),
        "closes": closes,
        "volumes": volumes,
        "avg_dollar_volume": avg_dollar_volume,
    }


def passes_liquidity_guardrail(market: dict[str, Any]) -> tuple[bool, str]:
    """Block sub-$0.50 names and illiquid ADV under $300k dollar volume."""
    price = market.get("current_price")
    if price is None:
        return False, "missing price"
    try:
        price_f = float(price)
    except (TypeError, ValueError):
        return False, "invalid price"
    if price_f < MIN_PRICE_USD:
        return False, f"price ${price_f:.2f} below ${MIN_PRICE_USD:.2f} floor"

    adv = float(market.get("avg_dollar_volume") or 0.0)
    if adv < MIN_AVG_DOLLAR_VOLUME:
        return False, f"ADV ${adv:,.0f} below ${MIN_AVG_DOLLAR_VOLUME:,.0f}"
    return True, "ok"


def is_complaint_post(text: str) -> bool:
    lower = text.lower()
    return any(re.search(pat, lower) for pat in COMPLAINT_PATTERNS)


def fetch_insider_activity(ticker: str, massive_key: str | None) -> tuple[bool, str]:
    if not massive_key:
        return False, "SEC Form 4 insider feed pending (set MASSIVE_API_KEY)"

    end = date.today()
    start = end - timedelta(days=30)
    url = f"{MASSIVE_BASE}/stocks/insiders/vX/activity"
    params = {
        "tickers": ticker,
        "transaction_date.gte": start.isoformat(),
        "transaction_date.lte": end.isoformat(),
        "limit": 100,
        "sort": "transaction_date.desc",
        "apiKey": massive_key,
    }
    payload = _massive_get_json(url, params, label=f"insiders/{ticker}")
    if payload is None:
        return False, "Insider lookup unavailable (Massive timeout/5xx)"

    results = payload.get("results") or []
    if not results:
        return False, "No Form 4/5 insider activity in the last 30 days"

    net_shares = sum(float(r.get("net_shares") or 0) for r in results)
    net_value = sum(float(r.get("net_value") or 0) for r in results)
    purchases = sum(float(r.get("purchase_shares") or 0) for r in results)
    sales = sum(float(r.get("sale_shares") or 0) for r in results)
    has_buy = purchases > 0 and net_shares > 0
    summary = (
        f"30d insider net shares={net_shares:,.0f}, net value=${net_value:,.0f}, "
        f"bought={purchases:,.0f}, sold={sales:,.0f} across {len(results)} day(s)"
    )
    return has_buy, summary


# ── Social data ──────────────────────────────────────────────────────────────


def classify_signal(text: str) -> str:
    lower = text.lower()
    if re.search(r"sold[\s-]?out|out of stock|restock|waitlist|notify me|back[\s-]?order", lower):
        return "Sell-Out Signal"
    if re.search(r"switched|dupe|instead of|competitor", lower):
        return "Competitor Switch"
    if re.search(r"bought|ordered|tried|obsessed|worth it|upgraded|recommend|favorite|favo(?:u)?rite", lower):
        return "Purchase Intent"
    if re.search(r"\blines?\b|\bwait(?:ing|ed)?\b|crowded|traffic", lower):
        return "Traffic Signal"
    return "Social Signal"


def strip_markdown(text: str) -> str:
    """Remove common markdown ornaments (###, **, *) from receipt quotes."""
    cleaned = text or ""
    cleaned = re.sub(r"^#{1,6}\s*", "", cleaned, flags=re.M)
    cleaned = re.sub(r"[#*_`]{1,}", " ", cleaned)
    cleaned = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def _posts_from_reddit_listing(
    children: list[dict[str, Any]],
    keyword: str,
    default_subreddit: str | None = None,
) -> list[dict[str, Any]]:
    posts: list[dict[str, Any]] = []
    for child in children:
        data = child.get("data") or child
        title = strip_markdown((data.get("title") or "").strip())
        selftext = strip_markdown((data.get("selftext") or "").strip())
        if selftext.lower() in {"[removed]", "[deleted]"}:
            selftext = ""
        selftext = selftext[:600]
        # Qualifier sees full Reddit context: title + selftext[:600].
        if title and selftext:
            quote = f"{title}. {selftext}"
        else:
            quote = title or selftext
        quote = strip_markdown(re.sub(r"\s+", " ", quote).strip())
        if not quote:
            continue
        if is_boilerplate_receipt(quote, None):
            continue
        subreddit = (data.get("subreddit") or default_subreddit or "reddit").strip()
        permalink = data.get("permalink") or ""
        url = data.get("url") or ""
        if permalink and not permalink.startswith("http"):
            url = f"https://www.reddit.com{permalink}"
        elif not url and data.get("id"):
            url = f"https://www.reddit.com/comments/{data['id']}"
        if not url:
            # Never invent placeholder receipts — skip posts without a real URL.
            continue
        full = f"{title}\n{selftext}".strip()
        posts.append(
            {
                "quote_text": quote[:800],
                "url": url,
                "source": f"r/{subreddit}",
                "score": int(data.get("score") or data.get("ups") or 0),
                "num_comments": int(data.get("num_comments") or 0),
                "created_utc": float(data.get("created_utc") or 0),
                "signal_type": classify_signal(full),
                "keyword": keyword,
                "body": full.lower(),
                "title": title,
                "selftext": selftext,
            }
        )
    return posts


def _reddit_get_json(url: str, params: dict[str, str]) -> dict[str, Any] | None:
    headers = {"User-Agent": USER_AGENT}

    def _fetch() -> dict[str, Any] | None:
        with http_client(headers=headers, follow_redirects=True) as http:
            resp = http.get(url, params=params)
            time.sleep(REDDIT_SLEEP_SEC)
            if resp.status_code == 429:
                time.sleep(REDDIT_SLEEP_SEC * 2)
                resp = http.get(url, params=params)
                time.sleep(REDDIT_SLEEP_SEC)
            if resp.status_code in {403, 429}:
                # Cloud runners often get blocked — callers fall back to RSS/DDGS.
                print(f"  reddit .json blocked ({resp.status_code}) → fallbacks")
                return None
            if resp.status_code >= 400 or "application/json" not in (
                resp.headers.get("content-type") or ""
            ):
                return None
            return resp.json()

    return run_with_timeout(_fetch, label="reddit GET", default=None)


def _parse_rss_datetime(value: str | None) -> float:
    if not value:
        return 0.0
    raw = value.strip()
    try:
        return parsedate_to_datetime(raw).timestamp()
    except (TypeError, ValueError, IndexError, OverflowError):
        pass
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0.0


def _html_to_text(html: str) -> str:
    text = re.sub(r"(?is)<script[^>]*>.*?</script>", " ", html or "")
    text = re.sub(r"(?is)<style[^>]*>.*?</style>", " ", text)
    text = re.sub(r"(?is)<br\s*/?>", " ", text)
    text = re.sub(r"(?is)</p>", " ", text)
    text = re.sub(r"(?is)<[^>]+>", " ", text)
    text = (
        text.replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", '"')
        .replace("&#39;", "'")
        .replace("&nbsp;", " ")
    )
    return re.sub(r"\s+", " ", text).strip()


def _posts_from_reddit_rss(
    xml_text: str,
    keyword: str,
    default_subreddit: str | None = None,
) -> list[dict[str, Any]]:
    """Parse Reddit Atom/RSS search feeds into the shared post shape."""
    if not xml_text or not xml_text.strip():
        return []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return []

    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "media": "http://search.yahoo.com/mrss/",
        "content": "http://purl.org/rss/1.0/modules/content/",
    }
    entries = root.findall("atom:entry", ns) or root.findall("entry")
    if not entries:
        channel = root.find("channel")
        entries = list(channel.findall("item")) if channel is not None else []

    children: list[dict[str, Any]] = []
    for entry in entries:
        title = (
            (entry.findtext("atom:title", default="", namespaces=ns) or entry.findtext("title") or "")
            .strip()
        )
        link_el = entry.find("atom:link", ns)
        link = ""
        if link_el is not None:
            link = (link_el.attrib.get("href") or "").strip()
        if not link:
            link = (entry.findtext("link") or "").strip()
        content = (
            entry.findtext("atom:content", default="", namespaces=ns)
            or entry.findtext("content:encoded", default="", namespaces=ns)
            or entry.findtext("description")
            or entry.findtext("atom:summary", default="", namespaces=ns)
            or ""
        )
        body = _html_to_text(content)[:500]
        cat = entry.find("atom:category", ns)
        subreddit = default_subreddit or "reddit"
        if cat is not None:
            label = (cat.attrib.get("label") or cat.attrib.get("term") or "").strip()
            if label.lower().startswith("r/"):
                subreddit = label[2:]
            elif label:
                subreddit = label
        updated = (
            entry.findtext("atom:updated", default="", namespaces=ns)
            or entry.findtext("updated")
            or entry.findtext("pubDate")
            or entry.findtext("published")
            or ""
        )
        children.append(
            {
                "title": title,
                "selftext": body,
                "url": link,
                "permalink": link,
                "subreddit": subreddit,
                "score": 1,
                "num_comments": 0,
                "created_utc": _parse_rss_datetime(updated),
            }
        )
    return _posts_from_reddit_listing(children, keyword, default_subreddit=default_subreddit)


def reddit_search_rss(
    keyword: str,
    subreddit: str | None = None,
) -> list[dict[str, Any]]:
    """
    Public Reddit RSS search — often still reachable when .json returns 403/429
    from GitHub Actions / cloud runner IPs.
    """
    if subreddit:
        path = f"/r/{subreddit}/search.rss?q={url_quote(keyword)}&restrict_sr=1&sort=new&t=month"
    else:
        path = f"/search.rss?q={url_quote(keyword)}&sort=new&t=month"
    url = f"https://www.reddit.com{path}"

    def _fetch() -> str | None:
        with http_client(headers={"User-Agent": USER_AGENT}, follow_redirects=True) as http:
            resp = http.get(url)
            time.sleep(REDDIT_SLEEP_SEC)
            if resp.status_code >= 400:
                print(f"  reddit RSS blocked ({resp.status_code})")
                return None
            return resp.text

    xml_text = run_with_timeout(_fetch, label="reddit RSS", default=None)
    if not xml_text:
        return []
    posts = _posts_from_reddit_rss(xml_text, keyword, default_subreddit=subreddit)
    if posts:
        print(f"  reddit RSS fallback: {len(posts)} posts for '{keyword}'")
    return posts


def reddit_search_ddgs(keyword: str) -> list[dict[str, Any]]:
    """DuckDuckGo `site:reddit.com` fallback when Reddit endpoints are empty/blocked."""
    client = _get_ddgs_client()
    if client is None:
        return []
    query = f'site:reddit.com "{keyword}"'

    def _search() -> list[Any]:
        return list(client.text(query, timelimit="m", max_results=25) or [])

    rows = run_with_timeout(_search, label="DDGS reddit", default=None)
    time.sleep(DDGS_SLEEP_SEC)
    if not rows:
        return []

    posts: list[dict[str, Any]] = []
    for idx, row in enumerate(rows, start=1):
        link = (row.get("href") or row.get("link") or "").strip()
        title = strip_markdown((row.get("title") or "").strip())
        snippet = strip_markdown((row.get("body") or row.get("snippet") or "").strip())
        if not link or "reddit.com" not in link.lower():
            continue
        if is_boilerplate_receipt(title or snippet, link):
            continue
        # Prefer full Reddit post body over DuckDuckGo meta-descriptions.
        hydrated = hydrate_reddit_post_from_url(link, keyword)
        if hydrated:
            hydrated["score"] = max(int(hydrated.get("score") or 0), max(1, 18 - idx))
            posts.append(hydrated)
            continue
        # If hydration fails, keep ONLY when the title itself is real buying proof —
        # never save raw "site owner hides" / Wikipedia snippets.
        if is_boilerplate_receipt(snippet, link) or is_boilerplate_receipt(title, link):
            continue
        if not has_buying_proof(f"{title}\n{snippet}") or is_question_or_advice_seeking(
            f"{title}\n{snippet}"
        ):
            continue
        sub = "reddit"
        match = re.search(r"reddit\.com/r/([^/?#]+)", link, flags=re.I)
        if match:
            sub = match.group(1)
        children = [
            {
                "title": title,
                "selftext": "",  # refuse DDGS body snippets as post content
                "url": link,
                "permalink": link,
                "subreddit": sub,
                "score": max(1, 18 - idx),
                "num_comments": 0,
                "created_utc": datetime.now(tz=timezone.utc).timestamp(),
            }
        ]
        posts.extend(_posts_from_reddit_listing(children, keyword))
    if posts:
        print(f"  reddit DDGS fallback: {len(posts)} hydrated/qualified posts for '{keyword}'")
    return posts


def reddit_search_official(subreddit: str, keyword: str) -> list[dict[str, Any]]:
    url = f"https://www.reddit.com/r/{subreddit}/search.json"
    params = {
        "q": keyword,
        "restrict_sr": "1",
        "t": "month",
        "sort": "relevance",
        "limit": str(REDDIT_SEARCH_LIMIT),
    }
    payload = _reddit_get_json(url, params)
    if not payload:
        return []
    children = ((payload.get("data") or {}).get("children")) or []
    return _posts_from_reddit_listing(children, keyword, default_subreddit=subreddit)


def reddit_search_general(keyword: str) -> list[dict[str, Any]]:
    """Site-wide Reddit search so active brands still surface outside curated subs."""
    url = "https://www.reddit.com/search.json"
    params = {
        "q": keyword,
        "sort": "relevance",
        "t": "month",
        "limit": str(REDDIT_SEARCH_LIMIT),
        "type": "link",
    }
    payload = _reddit_get_json(url, params)
    posts: list[dict[str, Any]] = []
    if payload:
        children = ((payload.get("data") or {}).get("children")) or []
        posts = _posts_from_reddit_listing(children, keyword)
    if not posts:
        posts = reddit_search_rss(keyword)
    if not posts:
        posts = reddit_search_ddgs(keyword)
    return posts


def reddit_search_arctic(subreddit: str, keyword: str, days: int = 30) -> list[dict[str, Any]]:
    """Fallback when Reddit.com blocks datacenter IPs (403)."""
    url = "https://arctic-shift.photon-reddit.com/api/posts/search"
    after = int((datetime.now(tz=timezone.utc) - timedelta(days=days)).timestamp())
    params = {
        "subreddit": subreddit,
        "query": keyword,
        "after": after,
        "limit": REDDIT_SEARCH_LIMIT,
        "sort": "desc",
    }
    def _fetch() -> Any:
        with http_client(headers={"User-Agent": USER_AGENT}) as http:
            resp = http.get(url, params=params)
            time.sleep(0.4)
            if resp.status_code >= 400:
                return None
            return resp.json()

    payload = run_with_timeout(_fetch, label="arctic-shift reddit", default=None)
    if not isinstance(payload, dict):
        return []

    rows = payload.get("data") or []
    if not isinstance(rows, list):
        return []
    return _posts_from_reddit_listing(rows, keyword, default_subreddit=subreddit)


def reddit_search(subreddit: str, keyword: str, days: int = 30) -> list[dict[str, Any]]:
    posts = reddit_search_official(subreddit, keyword)
    if not posts:
        posts = reddit_search_arctic(subreddit, keyword, days=days)
    if not posts:
        posts = reddit_search_rss(keyword, subreddit=subreddit)
    if not posts:
        posts = reddit_search_ddgs(keyword)
    return filter_posts_by_age(posts, days=days)


def dedupe_posts(posts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: set[str] = set()
    out: list[dict[str, Any]] = []
    for post in posts:
        key = (post.get("url") or post.get("quote_text") or "").lower()
        if not key or key in seen:
            continue
        seen.add(key)
        out.append(post)
    return out


def subreddit_from_post(post: dict[str, Any]) -> str:
    source = (post.get("source") or "").strip()
    if source.lower().startswith("r/"):
        return source[2:]
    return source


def is_finance_post(post: dict[str, Any]) -> bool:
    return subreddit_from_post(post).lower() in FINANCE_SUBREDDIT_SET


def filter_posts_by_age(posts: list[dict[str, Any]], days: int) -> list[dict[str, Any]]:
    cutoff = datetime.now(tz=timezone.utc).timestamp() - days * 86400
    kept: list[dict[str, Any]] = []
    for post in posts:
        created = float(post.get("created_utc") or 0)
        if created <= 0 or created >= cutoff:
            kept.append(post)
    return kept


def score_investor_chatter(posts: list[dict[str, Any]]) -> int:
    """0–100 crowding score from finance-subreddit mention intensity (14d window)."""
    if not posts:
        return 0
    mention_score = 0.0
    active_subs: set[str] = set()
    for post in posts:
        mention_score += 1 + min(post.get("score") or 0, 80) / 12.0 + min(post.get("num_comments") or 0, 60) / 15.0
        sub = subreddit_from_post(post).lower()
        if sub:
            active_subs.add(sub)
    intensity = clamp(mention_score * 4.0)
    breadth_bonus = clamp(len(active_subs) / max(len(FINANCE_SUBREDDITS), 1) * 35)
    volume_bonus = min(20.0, len(posts) * 2.0)
    return clamp(0.70 * intensity + 0.20 * breadth_bonus + 0.10 * volume_bonus)


def investor_upvote_total(posts: list[dict[str, Any]]) -> int:
    return int(sum(max(0, int(p.get("score") or 0)) for p in posts))


def is_crowded_investor_wave(
    post_count: int,
    upvote_total: int,
    price_change_30d: float,
) -> bool:
    """True only for meme/crowd waves confirmed by a real price move."""
    volume_crowd = post_count > INVESTOR_CROWD_POSTS or upvote_total > INVESTOR_CROWD_UPVOTES
    return bool(volume_crowd and price_change_30d > INVESTOR_CROWD_PRICE_PCT)


def effective_investor_chatter_score(
    raw_score: int,
    post_count: int,
    upvote_total: int,
    price_change_30d: float,
) -> int:
    """
    Early DD (1–12 finance posts, price flat/down) must NOT inflate priced-in.
    Only crowded waves with a confirming >8% 30d move keep the raw crowding score.
    """
    if is_crowded_investor_wave(post_count, upvote_total, price_change_30d):
        return clamp(raw_score)
    # Light/moderate DD chatter stays informative in social_sources but scores ~0 for parity.
    return 0


def fetch_investor_chatter(
    ticker: str, company: str
) -> tuple[int, list[dict[str, Any]], int, int]:
    """
    Separate Reddit pass across WSB / stocks / ValueInvesting / investing.
    High chatter pushes priced-in only when crowded+price confirms; never mixes
    into Real Consumer Proof quotes.
    Returns (raw_score, notable receipts, finance-sub post count, upvote total).
    """
    queries: list[str] = []
    symbol = (ticker or "").strip().upper()
    name = (company or "").strip()
    if symbol:
        queries.append(symbol)
        queries.append(f"${symbol}")
    if name and name.upper() != symbol:
        # Prefer the distinctive company / brand stem (drop trailing Inc/Corp noise).
        clean = re.sub(r"\b(inc|corp|corporation|ltd|llc|co)\.?$", "", name, flags=re.I).strip(" ,.")
        if clean:
            queries.append(clean)
    queries = list(dict.fromkeys(q for q in queries if q))

    collected: list[dict[str, Any]] = []
    for sub in FINANCE_SUBREDDITS:
        for query in queries[:2]:
            posts = reddit_search(sub, query, days=INVESTOR_LOOKBACK_DAYS)
            for post in posts:
                post = dict(post)
                post["signal_type"] = "Investor Buzz"
                post["channel"] = "investor"
                collected.append(post)

    posts = dedupe_posts(filter_posts_by_age(collected, days=INVESTOR_LOOKBACK_DAYS))
    score = score_investor_chatter(posts)
    upvotes = investor_upvote_total(posts)

    ranked = sorted(
        posts,
        key=lambda p: (p.get("score") or 0) + (p.get("num_comments") or 0),
        reverse=True,
    )
    receipts: list[dict[str, Any]] = []
    seen: set[str] = set()
    for post in ranked:
        key = (post.get("quote_text") or "").lower()
        if not key or key in seen:
            continue
        seen.add(key)
        receipts.append(post)
        if len(receipts) >= 3:
            break
    return score, receipts, len(posts), upvotes


def _platform_label(site: str) -> str:
    lower = site.lower()
    if "tiktok" in lower:
        return "TikTok"
    if "instagram" in lower:
        return "Instagram"
    if "facebook" in lower:
        return "Facebook"
    return site


def url_host(url: str) -> str:
    try:
        return (urlparse(url).netloc or "").lower()
    except Exception:  # noqa: BLE001
        return ""


def social_url_matches_platform(url: str, platform: str) -> bool:
    """Strict host check so DDGS Wikipedia/retailer fallbacks never count as TikTok/IG/FB."""
    suffix = PLATFORM_HOST_SUFFIX.get(platform)
    if not suffix:
        return True
    host = url_host(url)
    if not host:
        return False
    # Accept tiktok.com and www.tiktok.com / m.tiktok.com, etc.
    return host == suffix or host.endswith("." + suffix)


def is_boilerplate_receipt(quote: str, url: str | None = None) -> bool:
    blob = f"{quote or ''}\n{url or ''}".lower()
    return any(re.search(pat, blob) for pat in BOILERPLATE_PATTERNS)


def _social_hit_row(
    *,
    keyword: str,
    site: str,
    link: str,
    title: str,
    snippet: str,
    rank: int,
) -> dict[str, Any] | None:
    label = _platform_label(site)
    title_clean = strip_markdown((title or "").strip())
    snippet_clean = strip_markdown((snippet or "").strip())
    # Prefer the public post title; refuse DuckDuckGo/search meta-descriptions.
    if is_boilerplate_receipt(snippet_clean, link) or is_boilerplate_receipt(title_clean, link):
        return None
    quote = title_clean or ""
    if not link or not quote:
        return None
    blob = f"{title_clean}\n{snippet_clean}"
    if not has_buying_proof(blob) or is_question_or_advice_seeking(blob):
        return None
    if label in PLATFORM_HOST_SUFFIX and not social_url_matches_platform(link, label):
        return None
    return {
        "quote_text": quote[:500],
        "url": link,
        "source": label,
        "score": max(0, 20 - rank),
        "num_comments": 0,
        "created_utc": datetime.now(tz=timezone.utc).timestamp(),
        "signal_type": classify_signal(blob),
        "keyword": keyword,
        "body": blob.lower(),
        "title": title_clean,
        "selftext": "",
        "channel": "social_video",
    }


def fetch_serpapi_site_hits(
    keyword: str,
    site: str,
    api_key: str,
) -> list[dict[str, Any]]:
    """Google site: search via SerpApi for the past month (tbs=qdr:m)."""
    params = {
        "engine": "google",
        "q": f'site:{site} "{keyword}"',
        "tbs": "qdr:m",
        "num": "20",
        "api_key": api_key,
    }
    def _fetch() -> Any:
        with http_client() as http:
            resp = http.get(SERPAPI_BASE, params=params)
            time.sleep(0.4)
            if resp.status_code >= 400:
                print(f"  SerpApi {site} lookup failed ({resp.status_code})")
                return None
            return resp.json()

    payload = run_with_timeout(_fetch, label=f"SerpApi {site}", default=None)
    if not isinstance(payload, dict):
        return []

    organic = payload.get("organic_results") or []
    hits: list[dict[str, Any]] = []
    for row in organic:
        link = (row.get("link") or "").strip()
        title = (row.get("title") or "").strip()
        snippet = (row.get("snippet") or "").strip()
        if not link or not (title or snippet):
            continue
        hit = _social_hit_row(
            keyword=keyword,
            site=site,
            link=link,
            title=title,
            snippet=snippet,
            rank=int(row.get("position") or len(hits) + 1),
        )
        if hit:
            hits.append(hit)
    return hits


def _get_ddgs_client() -> Any | None:
    """Prefer the renamed `ddgs` package; fall back to duckduckgo_search."""
    timeout = int(EXTERNAL_HTTP_TIMEOUT_SEC)
    try:
        from ddgs import DDGS  # type: ignore

        try:
            return DDGS(timeout=timeout)
        except TypeError:
            return DDGS()
    except ImportError:
        pass
    try:
        from duckduckgo_search import DDGS  # type: ignore

        return DDGS(timeout=timeout)
    except ImportError:
        print(
            "  ddgs/duckduckgo-search not installed — social video discovery "
            "needs SERPAPI_KEY or `pip install ddgs`"
        )
        return None


def fetch_ddgs_site_hits(keyword: str, site: str) -> list[dict[str, Any]]:
    """Monthly site: search via DuckDuckGo (timelimit=m) with polite rate-limiting."""
    client = _get_ddgs_client()
    if client is None:
        return []
    query = f'site:{site} "{keyword}"'
    hits: list[dict[str, Any]] = []

    def _search() -> list[Any]:
        return list(client.text(query, timelimit="m", max_results=25) or [])

    rows = run_with_timeout(_search, label=f"DDGS {site}", default=None)
    time.sleep(DDGS_SLEEP_SEC)
    if rows is None:
        return []

    for idx, row in enumerate(rows, start=1):
        link = (row.get("href") or row.get("link") or "").strip()
        title = (row.get("title") or "").strip()
        snippet = (row.get("body") or row.get("snippet") or "").strip()
        if not link or not (title or snippet):
            continue
        hit = _social_hit_row(
            keyword=keyword,
            site=site,
            link=link,
            title=title,
            snippet=snippet,
            rank=idx,
        )
        if hit:
            hits.append(hit)
    return hits


def fetch_social_video_signals(
    keywords: list[str],
    serpapi_key: str | None,
) -> tuple[int, list[dict[str, Any]], dict[str, int]]:
    """
    TikTok + Instagram + Facebook mention velocity + receipt extraction.
    Prefer SerpApi Google site search; otherwise DuckDuckGo monthly fallback.
    Returns (score 0–100, public post receipts with titles/snippets/URLs, platform counts).
    """
    empty_counts = {"tiktok": 0, "instagram": 0, "facebook": 0}
    primary = next((k for k in keywords if k and str(k).strip()), None)
    if not primary:
        return 0, [], empty_counts

    by_platform: dict[str, list[dict[str, Any]]] = {
        "TikTok": [],
        "Instagram": [],
        "Facebook": [],
    }
    provider = "serpapi" if serpapi_key else "ddgs"

    def _fetch_one(site_label: tuple[str, str]) -> tuple[str, list[dict[str, Any]]]:
        site, label = site_label
        if serpapi_key:
            hits = fetch_serpapi_site_hits(primary, site, serpapi_key)
        else:
            hits = fetch_ddgs_site_hits(primary, site)
        for hit in hits:
            hit["source"] = label
        return label, hits

    with ThreadPoolExecutor(max_workers=3) as pool:
        for label, hits in pool.map(_fetch_one, SOCIAL_PLATFORMS):
            by_platform[label] = hits

    counts = {
        "tiktok": len(by_platform["TikTok"]),
        "instagram": len(by_platform["Instagram"]),
        "facebook": len(by_platform["Facebook"]),
    }
    all_hits = dedupe_posts(
        by_platform["TikTok"] + by_platform["Instagram"] + by_platform["Facebook"]
    )
    hit_count = len(all_hits)
    presence_bonus = (
        (8 if counts["tiktok"] else 0)
        + (8 if counts["instagram"] else 0)
        + (6 if counts["facebook"] else 0)
    )
    score = clamp(hit_count * 10 + presence_bonus)

    # Keep TikTok / Instagram / Facebook titles+snippets+URLs for the Gatekeeper.
    ranked = sorted(all_hits, key=lambda p: p.get("score") or 0, reverse=True)
    receipts = ranked[:RECEIPT_STORE_LIMIT]
    if hit_count:
        print(
            f"  social video via {provider}: "
            f"tt={counts['tiktok']} ig={counts['instagram']} fb={counts['facebook']}"
        )
    return score, receipts, counts


def score_buying_intent(posts: list[dict[str, Any]]) -> tuple[int, int]:
    """
    Buying Intent (demand_conviction): engagement-weighted intent language.
    Active brands with real posts typically land ~30–90 rather than 0.
    Soft floor from keyword density so cloud RSS/DDGS posts still differentiate.
    """
    weights = [intent_engagement_weight(p) for p in posts]
    intent_hits = sum(1 for w in weights if w > 0)
    total_weight = sum(weights)
    density = intent_hits / max(len(posts), 1) if posts else 0.0
    if intent_hits == 0 or total_weight <= 0:
        # Thin-but-real chatter: keep a continuous low score instead of hard zero
        # so Buying Buzz doesn't collapse onto a single plateau.
        if posts:
            return clamp(8 + min(18.0, len(posts) * 1.4)), 0
        return 0, 0

    # Base from cumulative engagement + hit count; calibrated for ~25 posts/month.
    engagement_score = min(70.0, total_weight * 3.2)
    hit_bonus = min(25.0, intent_hits * 3.5)
    coverage = min(18.0, density * 45.0)
    return clamp(engagement_score + hit_bonus + coverage), intent_hits


def recency_bonus(posts: list[dict[str, Any]], hours: int = 72) -> float:
    """0–25 bonus for consumer posts created in the last N hours."""
    cutoff = datetime.now(tz=timezone.utc).timestamp() - hours * 3600
    recent = 0
    for post in posts:
        created = float(post.get("created_utc") or 0)
        if created >= cutoff:
            recent += 1
    return min(25.0, recent * 4.0)


# ── Receipt Gatekeeper ───────────────────────────────────────────────────────


def consumer_platform_label(post: dict[str, Any]) -> str:
    source = (post.get("source") or "").strip()
    if source in {"TikTok", "Instagram", "Facebook"}:
        return source
    if source.lower().startswith("r/"):
        return "Reddit"
    channel = (post.get("channel") or "").lower()
    if channel == "social_video":
        return source or "TikTok"
    return "Reddit"


def _clip_receipt_quote(text: str) -> str:
    cleaned = strip_markdown(re.sub(r"\s+", " ", (text or "").strip().strip("\"'")))
    if len(cleaned) <= RECEIPT_MAX_CHARS:
        return cleaned
    cut = cleaned[: RECEIPT_MAX_CHARS - 1].rsplit(" ", 1)[0]
    return (cut or cleaned[: RECEIPT_MAX_CHARS - 1]).rstrip(",;:- ") + "…"


def build_brand_terms(company: str, keywords: list[str], ticker: str = "") -> list[str]:
    """Distinctive brand strings that must appear in a receipt's title/body."""
    terms: list[str] = []
    for raw in keywords:
        term = str(raw or "").strip().lower()
        if term:
            terms.append(term)
    clean = re.sub(
        r"\b(inc|corp|corporation|ltd|llc|co|company|group|holdings?)\.?\b",
        "",
        company or "",
        flags=re.I,
    ).strip(" ,.")
    if clean:
        terms.append(clean.lower())
    # Keep unique, prefer longer terms first for matching clarity.
    uniq = list(dict.fromkeys(t for t in terms if t))
    uniq.sort(key=len, reverse=True)
    return uniq


def term_in_text(term: str, blob: str) -> bool:
    if not term or not blob:
        return False
    if len(term) <= 2:
        return bool(re.search(rf"\b{re.escape(term)}\b", blob))
    return term in blob


def post_text_blob(post: dict[str, Any]) -> str:
    return " ".join(
        str(post.get(key) or "")
        for key in ("title", "selftext", "quote_text", "body")
    ).lower()


def post_matches_brand(post: dict[str, Any], brand_terms: list[str]) -> bool:
    """Require explicit company/keyword mention so broad-sub noise never attaches."""
    if not brand_terms:
        return False
    blob = post_text_blob(post)
    if any(term_in_text(term, blob) for term in brand_terms):
        return True
    # DDGS/RSS snippets are often truncated — trust the search keyword that fetched the post
    # when it is itself one of the configured brand terms.
    kw = str(post.get("keyword") or "").strip().lower()
    return bool(kw) and any(term_in_text(term, kw) or term_in_text(kw, term) for term in brand_terms)


def is_negative_sentiment(post: dict[str, Any]) -> bool:
    blob = post_text_blob(post)
    return any(re.search(pat, blob) for pat in NEGATIVE_SENTIMENT_PATTERNS)


def negative_sentiment_share(posts: list[dict[str, Any]]) -> float:
    if not posts:
        return 0.0
    neg = sum(1 for post in posts if is_negative_sentiment(post))
    return neg / max(len(posts), 1)


def heuristic_reject_reason(
    post: dict[str, Any],
    keywords: list[str],
    *,
    company: str = "",
    brand_terms: list[str] | None = None,
) -> str | None:
    """Strict FAIL reasons for the Consumer Proof Qualifier."""
    quote = (post.get("quote_text") or "").strip()
    body = (post.get("body") or quote).strip()
    title = (post.get("title") or "").strip()
    selftext = (post.get("selftext") or "").strip()
    url = str(post.get("url") or "")
    blob = f"{title}\n{selftext}\n{quote}\n{body}\n{url}".lower()
    if not url:
        return "missing url"
    terms = brand_terms if brand_terms is not None else build_brand_terms(company, keywords)
    if not post_matches_brand(post, terms):
        return "missing brand keyword/company match"
    if is_boilerplate_receipt(blob, url):
        return "wikipedia/corporate/search boilerplate"
    if is_negative_sentiment(post):
        return "negative sentiment / complaint"
    if any(re.search(pat, blob) for pat in HEURISTIC_COMPLAINT_PATTERNS):
        return "explicit complaint / return"
    if any(re.search(pat, blob) for pat in COMPLAINT_PATTERNS):
        return "complaint language"
    if any(re.search(pat, blob) for pat in SPAM_PATTERNS):
        return "spam/giveaway"
    if is_question_or_advice_seeking(blob):
        return "sizing/advice question — not proof"
    if not has_buying_proof(blob):
        return "no buying/restock/gift/recommend proof"
    source = str(post.get("source") or "").strip().lower()
    if source in BLOCKED_RECEIPT_SOURCES or source == "r/reddit":
        return "blocked meta source"
    platform = consumer_platform_label(post)
    if platform in PLATFORM_HOST_SUFFIX and not social_url_matches_platform(url, platform):
        return f"url host mismatch for {platform}"
    return None


def build_proof_excerpt(post: dict[str, Any]) -> str | None:
    """
    Build a clean 50–160 char self-contained excerpt naming product + buying behavior.
    Strips markdown ornaments.
    """
    title = strip_markdown((post.get("title") or "").strip())
    selftext = strip_markdown((post.get("selftext") or "").strip())
    raw_quote = strip_markdown((post.get("quote_text") or "").strip())
    pieces: list[str] = []
    for part in (title, selftext, raw_quote):
        if part and part.lower() not in " ".join(pieces).lower():
            pieces.append(part)
    combined = strip_markdown(re.sub(r"\s+", " ", ". ".join(pieces)).strip(" ."))
    if not combined:
        return None
    # Prefer the first 1–2 sentences that still contain buying proof.
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", combined) if s.strip()]
    chosen = ""
    for sentence in sentences:
        trial = f"{chosen} {sentence}".strip() if chosen else sentence
        if has_buying_proof(trial):
            chosen = trial
            if len(chosen) >= RECEIPT_MIN_CHARS:
                break
        elif not chosen and has_buying_proof(sentence):
            chosen = sentence
            break
    if not chosen:
        chosen = combined
    excerpt = _clip_receipt_quote(chosen)
    if len(excerpt) < RECEIPT_MIN_CHARS:
        return None
    if not has_buying_proof(excerpt):
        # Keep product context from title if the clipped body lost the verb.
        with_title = _clip_receipt_quote(
            f"{title}. {excerpt}" if title and title.lower() not in excerpt.lower() else excerpt
        )
        if has_buying_proof(with_title) and len(with_title) >= RECEIPT_MIN_CHARS:
            excerpt = with_title
        else:
            return None
    if is_question_or_advice_seeking(excerpt) or is_boilerplate_receipt(excerpt):
        return None
    return excerpt


def _enrich_consumer_receipt(
    post: dict[str, Any],
    *,
    brand_terms: list[str] | None = None,
) -> dict[str, Any] | None:
    """PASS path: normalize a qualified buying-proof receipt; None on FAIL."""
    if post.get("signal_type") == "Investor Buzz" or is_finance_post(post):
        return None
    url = str(post.get("url") or "").strip()
    if not url:
        return None
    if brand_terms is not None and not post_matches_brand(post, brand_terms):
        return None
    reason = heuristic_reject_reason(post, [], brand_terms=brand_terms or [])
    if reason:
        return None
    excerpt = build_proof_excerpt(post)
    if not excerpt:
        return None
    platform = consumer_platform_label(post)
    if platform in PLATFORM_HOST_SUFFIX and not social_url_matches_platform(url, platform):
        return None
    enriched = dict(post)
    enriched["quote_text"] = excerpt
    enriched["url"] = url
    enriched["signal_type"] = classify_signal(
        f"{post.get('title') or ''}\n{post.get('selftext') or ''}\n{excerpt}"
    )
    if platform in {"TikTok", "Instagram", "Facebook"}:
        enriched["source"] = platform
    elif not str(enriched.get("source") or "").startswith("r/"):
        enriched["source"] = "Reddit"
    return enriched


def heuristic_gatekeeper(
    posts: list[dict[str, Any]],
    company: str,
    keywords: list[str],
) -> list[dict[str, Any]]:
    """Hard-heuristic Consumer Proof Qualifier (PASS / FAIL)."""
    brand_terms = build_brand_terms(company, keywords)
    scored: list[tuple[float, dict[str, Any]]] = []
    rejected = 0
    for post in posts:
        reason = heuristic_reject_reason(
            post, keywords, company=company, brand_terms=brand_terms
        )
        if reason:
            rejected += 1
            continue
        enriched = _enrich_consumer_receipt(post, brand_terms=brand_terms)
        if enriched is None:
            rejected += 1
            continue
        quote = enriched["quote_text"]
        length_score = 1.0 if RECEIPT_MIN_CHARS <= len(quote) <= RECEIPT_MAX_CHARS else 0.55
        engagement = min(post.get("score") or 0, 100) / 40.0 + min(
            post.get("num_comments") or 0, 50
        ) / 25.0
        platform = consumer_platform_label(enriched)
        platform_bonus = (
            0.45 if platform in {"TikTok", "Instagram"} else 0.35 if platform == "Facebook" else 0.0
        )
        total = length_score + 1.5 + engagement + platform_bonus
        enriched["gatekeeper"] = "heuristic"
        scored.append((total, enriched))

    scored.sort(key=lambda item: item[0], reverse=True)
    kept = _interleave_platform_receipts(scored, RECEIPT_STORE_LIMIT)
    print(f"  qualifier(heuristic): pool={len(posts)} fail={rejected} pass={len(kept)}")
    return kept


def fallback_keep_receipts(
    posts: list[dict[str, Any]],
    limit: int = RECEIPT_STORE_LIMIT,
    *,
    company: str = "",
    keywords: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Deprecated loose path — now identical to the strict heuristic qualifier."""
    return heuristic_gatekeeper(posts, company, keywords or [])[:limit]


def _interleave_platform_receipts(
    scored: list[tuple[float, dict[str, Any]]],
    limit: int,
) -> list[dict[str, Any]]:
    """
    Round-robin across Reddit / TikTok / Instagram / Facebook so social-video
    quotes appear near the top alongside Reddit instead of being buried.
    """
    buckets: dict[str, list[dict[str, Any]]] = {
        "Reddit": [],
        "TikTok": [],
        "Instagram": [],
        "Facebook": [],
        "Other": [],
    }
    seen: set[str] = set()
    for _, post in scored:
        key = (post.get("quote_text") or "").lower()
        if not key or key in seen:
            continue
        if len(post.get("quote_text") or "") < RECEIPT_HEURISTIC_MIN_CHARS:
            continue
        seen.add(key)
        label = consumer_platform_label(post)
        buckets[label if label in buckets else "Other"].append(post)

    out: list[dict[str, Any]] = []
    order = ["TikTok", "Instagram", "Facebook", "Reddit", "Other"]
    while len(out) < limit:
        progressed = False
        for label in order:
            if not buckets[label]:
                continue
            out.append(buckets[label].pop(0))
            progressed = True
            if len(out) >= limit:
                break
        if not progressed:
            break
    return out


def _parse_gatekeeper_json(raw: str) -> list[dict[str, Any]]:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        payload = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}|\[.*\]", text, flags=re.S)
        if not match:
            return []
        try:
            payload = json.loads(match.group(0))
        except json.JSONDecodeError:
            return []
    if isinstance(payload, dict):
        payload = payload.get("receipts") or payload.get("quotes") or []
    if not isinstance(payload, list):
        return []
    cleaned: list[dict[str, Any]] = []
    for row in payload:
        if not isinstance(row, dict):
            continue
        # Binary qualifier: skip explicit FAILs when the model returns a verdict.
        verdict = str(row.get("verdict") or row.get("pass") or "pass").strip().lower()
        if verdict in {"fail", "false", "0", "no"}:
            continue
        quote = _clip_receipt_quote(
            str(row.get("excerpt") or row.get("quote") or row.get("quote_text") or "")
        )
        platform = str(row.get("platform") or row.get("source") or "Reddit").strip()
        url = str(row.get("url") or "").strip()
        if not quote or not url:
            continue
        if len(quote) < RECEIPT_MIN_CHARS:
            continue
        if is_boilerplate_receipt(quote, url):
            continue
        if is_question_or_advice_seeking(quote) or not has_buying_proof(quote):
            continue
        cleaned.append(
            {
                "quote_text": quote,
                "source": platform if platform in {"Reddit", "TikTok", "Instagram", "Facebook"} else "Reddit",
                "url": url,
                "signal_type": str(row.get("signal_type") or "Purchase Intent"),
                "score": int(row.get("score") or 0),
                "num_comments": 0,
                "created_utc": datetime.now(tz=timezone.utc).timestamp(),
                "body": quote.lower(),
                "title": quote,
                "selftext": "",
                "gatekeeper": "llm",
            }
        )
    return cleaned[:12]


def llm_receipt_gatekeeper(
    posts: list[dict[str, Any]],
    *,
    company: str,
    ticker: str,
    keywords: list[str],
    openai_key: str | None,
    anthropic_key: str | None,
) -> list[dict[str, Any]] | None:
    """
    Strict binary Consumer Proof Qualifier via gpt-4o-mini or claude-3-5-haiku.
    Returns None when no API key / request fails so caller can heuristic-fallback.
    """
    if not openai_key and not anthropic_key:
        return None

    candidates = []
    for post in posts[:24]:
        if post.get("signal_type") == "Investor Buzz" or is_finance_post(post):
            continue
        candidates.append(
            {
                "platform": consumer_platform_label(post),
                "source": post.get("source"),
                "title": (post.get("title") or "")[:200],
                "selftext": (post.get("selftext") or "")[:600],
                "quote": (post.get("quote_text") or "")[:400],
                "url": post.get("url"),
                "score": post.get("score") or 0,
            }
        )
    if not candidates:
        return []

    system = (
        "You are Undercurrent's Consumer Proof Qualifier. Apply a STRICT binary PASS/FAIL. "
        "PASS ONLY IF a real consumer describes buying, restocking, hunting for, gifting, or "
        "enthusiastically recommending the brand's product. "
        "FAIL IMMEDIATELY IF it is a sizing/fit question ('should I buy', 'worth it?'), a "
        "complaint/bug/return ('worst', 'broke', 'refund', 'terrible'), corporate/ad copy, "
        "Wikipedia/search meta text, or an off-topic mention. "
        "For every PASS, return a clean self-contained 1–2 sentence excerpt "
        f"({RECEIPT_MIN_CHARS}-{RECEIPT_MAX_CHARS} characters) with NO markdown (#,*) that clearly "
        "names the product and buying behavior. Return JSON only."
    )
    user = {
        "ticker": ticker,
        "company": company,
        "keywords": keywords[:6],
        "instructions": (
            "Return JSON: "
            '{"receipts":[{"verdict":"PASS|FAIL","excerpt":"...","platform":"Reddit|TikTok|Instagram|Facebook",'
            '"url":"https://...","signal_type":"Purchase Intent|Sell-Out Signal|Traffic Signal"}]} '
            "Include PASS rows only when undeniable buyer proof. Use only provided candidate URLs. "
            "Do not invent links or quotes."
        ),
        "candidates": candidates,
    }

    try:
        if openai_key:

            def _openai() -> list[dict[str, Any]] | None:
                with http_client() as http:
                    resp = http.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {openai_key}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "model": "gpt-4o-mini",
                            "temperature": 0.2,
                            "response_format": {"type": "json_object"},
                            "messages": [
                                {"role": "system", "content": system},
                                {"role": "user", "content": json.dumps(user)},
                            ],
                        },
                    )
                    resp.raise_for_status()
                    content = (
                        (((resp.json().get("choices") or [{}])[0].get("message") or {}).get("content"))
                        or ""
                    )
                    return _parse_gatekeeper_json(content)

            return run_with_timeout(_openai, label="openai gatekeeper", default=None)

        def _anthropic() -> list[dict[str, Any]] | None:
            with http_client() as http:
                resp = http.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": anthropic_key or "",
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json",
                    },
                    json={
                        "model": "claude-3-5-haiku-latest",
                        "max_tokens": 900,
                        "temperature": 0.2,
                        "system": system,
                        "messages": [{"role": "user", "content": json.dumps(user)}],
                    },
                )
                resp.raise_for_status()
                blocks = resp.json().get("content") or []
                content = "".join(
                    block.get("text", "") for block in blocks if isinstance(block, dict)
                )
                return _parse_gatekeeper_json(content)

        return run_with_timeout(_anthropic, label="anthropic gatekeeper", default=None)
    except Exception as exc:  # noqa: BLE001
        print(f"  receipt gatekeeper LLM failed ({exc}); using heuristic fallback")
        return None


def apply_receipt_gatekeeper(
    posts: list[dict[str, Any]],
    *,
    company: str,
    ticker: str,
    keywords: list[str],
    openai_key: str | None,
    anthropic_key: str | None,
) -> list[dict[str, Any]]:
    """
    Strict Consumer Proof Qualifier before writing receipts.

    Prefer LLM PASS/FAIL when OPENAI_API_KEY / ANTHROPIC_API_KEY is set; always
    fall back to the hard buying-proof heuristic. Never keeps vague questions,
    complaints, or search-engine boilerplate.
    """
    brand_terms = build_brand_terms(company, keywords)
    llm_kept = llm_receipt_gatekeeper(
        posts,
        company=company,
        ticker=ticker,
        keywords=keywords,
        openai_key=openai_key,
        anthropic_key=anthropic_key,
    )
    if llm_kept is not None:
        # Re-validate LLM excerpts with the same hard FAIL rules.
        scored: list[tuple[float, dict[str, Any]]] = []
        for post in llm_kept:
            enriched = _enrich_consumer_receipt(post, brand_terms=brand_terms)
            if enriched is None:
                continue
            enriched["gatekeeper"] = "llm"
            scored.append((float(post.get("score") or 0), enriched))
        kept = _interleave_platform_receipts(scored, RECEIPT_STORE_LIMIT)
        print(f"  qualifier(llm): candidates={len(posts)} pass={len(kept)}")
        if kept:
            return kept
        print("  qualifier(llm): zero PASS after re-check — falling back to heuristic")
    return heuristic_gatekeeper(posts, company, keywords)


def fetch_google_trends(keywords: list[str]) -> list[float]:
    if not keywords:
        return []
    try:
        from pytrends.request import TrendReq
    except ImportError:
        print("  pytrends not installed; social sparkline will be Reddit-only")
        return []

    # Google Trends allows up to 5 terms; keep the strongest seed keywords.
    terms = [k for k in keywords[:4] if k]
    if not terms:
        return []
    def _trends() -> list[float]:
        # Strict 5s socket timeout; avoid retries= (breaks urllib3 v2).
        pytrends = TrendReq(hl="en-US", tz=360, timeout=(EXTERNAL_HTTP_TIMEOUT_SEC, EXTERNAL_HTTP_TIMEOUT_SEC))
        pytrends.build_payload(terms, timeframe="today 1-m")
        frame = pytrends.interest_over_time()
        time.sleep(0.4)
        if frame is None or frame.empty:
            return []
        value_cols = [c for c in frame.columns if c != "isPartial"]
        series = frame[value_cols].mean(axis=1).tolist()
        return [float(v) for v in series]

    result = run_with_timeout(_trends, label="Google Trends / pytrends", default=None)
    return result or []


def compute_social_metrics(
    ticker_row: dict[str, Any],
    serpapi_key: str | None = None,
    openai_key: str | None = None,
    anthropic_key: str | None = None,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    ticker = str(ticker_row.get("ticker") or "")
    company = str(ticker_row.get("company") or "")
    keywords = list(ticker_row.get("keywords") or [])[:3]
    subreddits = [s for s in (ticker_row.get("subreddits") or [])[:2] if s.lower() not in FINANCE_SUBREDDIT_SET]
    collected: list[dict[str, Any]] = []
    active_subs: set[str] = set()
    mention_score = 0.0

    # 1) Subreddit-scoped + general Reddit searches in parallel.
    def _reddit_sub(pair: tuple[str, str]) -> tuple[str, list[dict[str, Any]]]:
        sub, keyword = pair
        return sub, reddit_search(sub, keyword)

    sub_jobs = [(sub, kw) for sub in subreddits for kw in keywords]
    with ThreadPoolExecutor(max_workers=PIPELINE_MAX_WORKERS) as pool:
        for sub, posts in pool.map(_reddit_sub, sub_jobs):
            if posts:
                active_subs.add(sub)
            collected.extend(posts)
        for posts in pool.map(reddit_search_general, keywords):
            collected.extend(posts)

    brand_terms = build_brand_terms(
        company, list(ticker_row.get("keywords") or [])[:6] or keywords, ticker
    )

    # Strip finance-sub leaks + require brand match so r/vegan noise never attaches to OTLY.
    all_posts = [
        p
        for p in dedupe_posts(collected)
        if not is_finance_post(p) and post_matches_brand(p, brand_terms)
    ]
    for post in all_posts:
        # Negatives still counted for backlash penalty, but not for positive mention heat.
        if is_negative_sentiment(post):
            continue
        mention_score += 1 + min(post["score"], 50) / 10.0 + min(post.get("num_comments") or 0, 40) / 20.0
        sub = subreddit_from_post(post)
        if sub and sub in subreddits:
            active_subs.add(sub)

    # 3) Investor crowding pass (WSB / stocks / ValueInvesting / investing).
    (
        investor_chatter_score_raw,
        investor_receipts,
        investor_post_count,
        investor_upvote_total,
    ) = fetch_investor_chatter(ticker, company)

    # 4) TikTok + Instagram + Facebook weekly velocity (SerpApi or DDGS fallback).
    social_video_score, social_video_receipts, platform_counts = fetch_social_video_signals(
        keywords, serpapi_key
    )
    social_video_receipts = [
        p
        for p in social_video_receipts
        if post_matches_brand(p, brand_terms) and not is_negative_sentiment(p)
    ]

    trends = fetch_google_trends(keywords)
    trend_avg = sum(trends) / len(trends) if trends else 0.0
    # Trend delta: recent interest vs earlier window in the sparkline series.
    if trends and len(trends) >= 4:
        mid = len(trends) // 2
        earlier = sum(trends[:mid]) / max(mid, 1)
        later = sum(trends[mid:]) / max(len(trends) - mid, 1)
        trend_delta = max(0.0, later - earlier)
    else:
        trend_delta = 0.0

    positive_posts = [p for p in all_posts if not is_negative_sentiment(p)]
    # When Reddit .json is blocked, social-video titles/snippets still carry buying-intent language.
    consumer_intent_pool = dedupe_posts(positive_posts + social_video_receipts)
    recent_boost = recency_bonus(consumer_intent_pool)

    # Social velocity / buyingBuzz input: continuous volume + recency + trends + video.
    # Investor chatter is intentionally excluded — it feeds pricedInPct instead.
    volume_component = clamp(
        mention_score * 2.6
        + min(28.0, len(consumer_intent_pool) * 1.8)
        + recent_boost
    )
    reddit_component = volume_component
    trends_component = clamp(0.75 * trend_avg + 0.45 * trend_delta)
    if social_video_score > 0:
        social_velocity = clamp(
            0.46 * reddit_component
            + 0.22 * trends_component
            + 0.22 * social_video_score
            + 0.10 * recent_boost
        )
    else:
        social_velocity = clamp(
            0.58 * reddit_component + 0.30 * trends_component + 0.12 * recent_boost
        )

    breadth = clamp(
        (len(active_subs) / max(len(subreddits), 1)) * 40
        + (1 if trends else 0) * 15
        + (1 if social_video_score > 0 else 0) * 15
        + min(len(all_posts) + len(social_video_receipts), 25) * 1.2
        + min(12.0, recent_boost * 0.4)
    )

    demand_conviction, intent_hits = score_buying_intent(consumer_intent_pool)

    # If majority of brand-matched posts are negative, crush buyingBuzz so backlash
    # never paints as green Unpriced Buzz.
    neg_share = negative_sentiment_share(all_posts)
    if neg_share > 0.5:
        social_velocity = clamp(social_velocity * 0.35)
        demand_conviction = clamp(demand_conviction * 0.35)
        print(
            f"  negative backlash penalty: {neg_share:.0%} negative posts → "
            f"velocity={social_velocity}, intent={demand_conviction}"
        )

    # Cross-platform Receipt Gatekeeper (Reddit + TikTok/IG/FB). Investor buzz stays separate.
    gate_keywords = list(ticker_row.get("keywords") or [])[:6] or keywords
    consumer_pool = [
        p
        for p in (all_posts + social_video_receipts)
        if p.get("quote_text")
        and p.get("url")
        and not is_finance_post(p)
        and p.get("signal_type") != "Investor Buzz"
        and post_matches_brand(p, brand_terms)
        and not is_negative_sentiment(p)
    ]
    gated_receipts = apply_receipt_gatekeeper(
        consumer_pool,
        company=company,
        ticker=ticker,
        keywords=gate_keywords,
        openai_key=openai_key,
        anthropic_key=anthropic_key,
    )
    # Empty is better than filler — never backfill with unqualified snippets.

    # Persist up to 50 qualified consumer proofs + tagged investor receipts (UI filters Investor Buzz).
    consumer_kept = gated_receipts[:RECEIPT_STORE_LIMIT]
    mixed_receipts = consumer_kept + investor_receipts
    final_receipts: list[dict[str, Any]] = []
    seen_urls: set[str] = set()
    for post in mixed_receipts:
        url_key = (post.get("url") or post.get("quote_text") or "").lower()
        if not url_key or url_key in seen_urls:
            continue
        if not (post.get("quote_text") or "").strip():
            continue
        seen_urls.add(url_key)
        final_receipts.append(post)

    print(
        f"  receipts: pool={len(consumer_pool)} consumer={len(consumer_kept)} "
        f"investor={len(investor_receipts)} final={len(final_receipts)}"
    )

    social_spark = normalize_series(trends) if trends else normalize_series(
        [float(p["score"]) for p in sorted(all_posts, key=lambda p: p["created_utc"])][-30:]
    )

    social_sources = {
        "reddit": len(all_posts),
        "tiktok": int(platform_counts.get("tiktok") or 0),
        "instagram": int(platform_counts.get("instagram") or 0),
        "facebook": int(platform_counts.get("facebook") or 0),
        "investor_subs": investor_post_count,
        "investor_upvotes": investor_upvote_total,
        "trends": 1 if trends else 0,
    }

    raw_demand = (social_velocity + demand_conviction) / 2.0

    return (
        {
            "social_velocity": social_velocity,
            "breadth": breadth,
            "demand_conviction": demand_conviction,
            "investor_chatter_score": investor_chatter_score_raw,
            "investor_posts": investor_post_count,
            "investor_upvotes": investor_upvote_total,
            "social_video_score": social_video_score,
            "social_sources": social_sources,
            "raw_demand_strength": raw_demand,
            "social_sparkline": social_spark,
            "reddit_posts": len(all_posts),
            "intent_hits": intent_hits,
        },
        final_receipts,
    )


def compute_parity_and_alpha(
    price_change_30d: float,
    social_velocity: int,
    demand_conviction: int,
    breadth: int,
    materiality_score: int,
    investor_chatter_score: int = 0,
    news_coverage_score: int = 0,
) -> tuple[int, int]:
    """
    Parity (priced-in pressure) rises with price run-up, finance-sub crowding,
    and financial media coverage. High niche consumer buzz + silent WSB/news
    keeps parity lower (Unpriced Buzz).
    """
    runup_score = clamp(abs(price_change_30d) * 200)  # 50% move → 100
    parity = clamp(
        0.32 * runup_score
        + 0.28 * investor_chatter_score
        + 0.20 * news_coverage_score
        + 0.12 * (100 - social_velocity)
        + 0.08 * (100 - demand_conviction)
    )
    unpriced = 100 - runup_score
    # Alpha prefers consumer demand that finance subs / media have not crowded yet.
    alpha = clamp(
        0.26 * social_velocity
        + 0.22 * demand_conviction
        + 0.16 * unpriced
        + 0.12 * breadth
        + 0.10 * materiality_score
        + 0.08 * (100 - investor_chatter_score)
        + 0.06 * (100 - news_coverage_score)
    )
    return parity, alpha


# ── Persist ──────────────────────────────────────────────────────────────────


def upsert_daily_signal(client: Client, row: dict[str, Any]) -> None:
    global _HAS_CURRENT_PRICE_COLUMN, _HAS_INVESTOR_CHATTER_COLUMN, _HAS_SOCIAL_SOURCES_COLUMN
    payload = dict(row)
    if _HAS_CURRENT_PRICE_COLUMN is False:
        payload.pop("current_price", None)
    if _HAS_INVESTOR_CHATTER_COLUMN is False:
        payload.pop("investor_chatter_score", None)
    if _HAS_SOCIAL_SOURCES_COLUMN is False:
        payload.pop("social_sources", None)

    optional_notes = {
        "current_price": (
            "daily_signals.current_price column missing — storing price in sparkline_data only. "
            "Run: ALTER TABLE daily_signals ADD COLUMN IF NOT EXISTS current_price numeric;"
        ),
        "investor_chatter_score": (
            "daily_signals.investor_chatter_score column missing — storing in sparkline_data only. "
            "Run scripts/migrate_social_v2.sql"
        ),
        "social_sources": (
            "daily_signals.social_sources column missing — storing in sparkline_data only. "
            "Run scripts/migrate_social_v2.sql"
        ),
    }

    for _ in range(4):
        try:
            client.table("daily_signals").upsert(payload, on_conflict="signal_date,ticker").execute()
            if "current_price" in payload:
                _HAS_CURRENT_PRICE_COLUMN = True
            if "investor_chatter_score" in payload:
                _HAS_INVESTOR_CHATTER_COLUMN = True
            if "social_sources" in payload:
                _HAS_SOCIAL_SOURCES_COLUMN = True
            return
        except APIError as exc:
            message = str(exc).lower()
            # Prefer an exact column mention; otherwise strip one optional field at a time.
            candidate = next((col for col in optional_notes if col in payload and col in message), None)
            if candidate is None and ("pgrst204" in message or "schema cache" in message):
                candidate = next((col for col in optional_notes if col in payload), None)
            if not candidate:
                raise
            print(f"  note: {optional_notes[candidate]}")
            if candidate == "current_price":
                _HAS_CURRENT_PRICE_COLUMN = False
            elif candidate == "investor_chatter_score":
                _HAS_INVESTOR_CHATTER_COLUMN = False
            elif candidate == "social_sources":
                _HAS_SOCIAL_SOURCES_COLUMN = False
            payload.pop(candidate, None)
    raise SystemExit("Failed to upsert daily_signals after stripping optional columns")


def purge_unqualified_receipts(client: Client) -> int:
    """Delete Wikipedia / DDGS meta / complaint noise from the receipts table."""
    deleted = 0
    for pattern in UNQUALIFIED_RECEIPT_ILIKE:
        try:
            result = client.table("receipts").delete().ilike("quote_text", pattern).execute()
            batch = len(result.data or [])
            deleted += batch
            if batch:
                print(f"  purged {batch} receipt(s) matching {pattern!r}")
        except Exception as exc:  # noqa: BLE001
            print(f"  WARNING purge {pattern!r}: {exc}")
    try:
        result = client.table("receipts").delete().eq("source", "r/reddit").execute()
        batch = len(result.data or [])
        deleted += batch
        if batch:
            print(f"  purged {batch} receipt(s) with source='r/reddit'")
    except Exception as exc:  # noqa: BLE001
        print(f"  WARNING purge source r/reddit: {exc}")
    print(f"Purged {deleted} unqualified receipt row(s)")
    return deleted


def replace_receipts(client: Client, signal_date: str, ticker: str, receipts: list[dict[str, Any]]) -> None:
    """
    Replace receipts for (ticker, signal_date).

    Builds a clean payload first; only deletes the prior day after we know we have
    rows to write (or intentionally clear). Chunks inserts and logs Supabase errors.
    """
    payload: list[dict[str, Any]] = []
    for r in receipts:
        quote = str(r.get("quote_text") or "").strip()
        if len(quote) < RECEIPT_HEURISTIC_MIN_CHARS:
            continue
        source = str(r.get("source") or "").strip() or "Reddit"
        signal_type = str(r.get("signal_type") or "").strip() or "Social Signal"
        payload.append(
            {
                "signal_date": signal_date,
                "ticker": ticker,
                "signal_type": signal_type,
                "source": source,
                "quote_text": quote[:2000],
                "url": (r.get("url") or None),
            }
        )

    if not payload:
        # Prefer an empty card over preserving yesterday's Wikipedia / DDGS junk.
        try:
            client.table("receipts").delete().eq("signal_date", signal_date).eq(
                "ticker", ticker
            ).execute()
        except Exception as exc:  # noqa: BLE001
            print(f"  ERROR receipts clear {ticker}@{signal_date}: {exc}")
            raise
        print(f"  receipts upsert {ticker}: 0 qualified quotes — cleared day")
        return

    try:
        client.table("receipts").delete().eq("signal_date", signal_date).eq("ticker", ticker).execute()
    except Exception as exc:  # noqa: BLE001
        print(f"  ERROR receipts delete {ticker}@{signal_date}: {exc}")
        raise

    inserted = 0
    try:
        for i in range(0, len(payload), RECEIPT_INSERT_CHUNK):
            chunk = payload[i : i + RECEIPT_INSERT_CHUNK]
            result = client.table("receipts").insert(chunk).execute()
            inserted += len(result.data or chunk)
        print(f"  receipts upsert {ticker}: wrote {inserted}/{len(payload)} quote(s)")
    except Exception as exc:  # noqa: BLE001
        print(
            f"  ERROR receipts insert {ticker}@{signal_date} "
            f"(inserted={inserted}/{len(payload)}): {exc}"
        )
        raise


def copy_forward_receipts(
    client: Client,
    ticker: str,
    signal_date: str,
) -> list[dict[str, Any]]:
    """If today's scrape produced no receipts, reuse the newest prior day's quotes."""
    try:
        result = (
            client.table("receipts")
            .select("signal_date,signal_type,source,quote_text,url")
            .eq("ticker", ticker)
            .lt("signal_date", signal_date)
            .order("signal_date", desc=True)
            .limit(RECEIPT_STORE_LIMIT)
            .execute()
        )
    except Exception as exc:  # noqa: BLE001
        print(f"  ERROR receipts copy-forward lookup {ticker}: {exc}")
        return []

    rows = result.data or []
    if not rows:
        return []
    prior_date = rows[0].get("signal_date")
    prior = [r for r in rows if r.get("signal_date") == prior_date]
    reused: list[dict[str, Any]] = []
    for r in prior:
        quote = str(r.get("quote_text") or "").strip()
        url = str(r.get("url") or "")
        if len(quote) < RECEIPT_MIN_CHARS:
            continue
        if is_boilerplate_receipt(quote, url):
            continue
        if is_question_or_advice_seeking(quote) or not has_buying_proof(quote):
            # Investor buzz may not have buying verbs — keep those tagged rows only.
            signal_type = str(r.get("signal_type") or "")
            if not signal_type.lower().startswith("investor"):
                continue
        reused.append(
            {
                "signal_type": r.get("signal_type") or "Social Signal",
                "source": r.get("source") or "Reddit",
                "quote_text": quote,
                "url": r.get("url"),
            }
        )
    print(
        f"  receipts copy-forward {ticker}: reusing {len(reused)}/{len(prior)} "
        f"qualified quote(s) from {prior_date}"
    )
    return reused


def gather_ticker(
    ticker_row: dict[str, Any],
    massive_key: str | None,
    signal_date: str,
    serpapi_key: str | None = None,
    prefetched_bars: list[dict[str, Any]] | None = None,
    openai_key: str | None = None,
    anthropic_key: str | None = None,
) -> dict[str, Any] | None:
    """Collect market + social metrics without writing (pass 1). Returns None if skipped."""
    ticker = ticker_row["ticker"]
    print(f"\n→ {ticker}")

    bars, source = fetch_bars(ticker, massive_key, prefetched=prefetched_bars)
    market = compute_market_metrics(bars)
    price_label = f"${market['current_price']:.2f}" if market.get("current_price") is not None else "n/a"
    print(
        f"  market via {source}: price={price_label}, Δ30d={market['price_change_30d']:.2%}, "
        f"vol_surge={market['volume_surge']}, bars={len(bars)}"
    )

    ok, reason = passes_liquidity_guardrail(market)
    if not ok:
        print(f"  skip {ticker}: liquidity guardrail — {reason}")
        return None

    has_insider_buy, insider_summary = fetch_insider_activity(ticker, massive_key)
    news = fetch_news_coverage(ticker, massive_key)
    print(
        f"  news via {news['news_source']}: score={news['news_coverage_score']}, "
        f"hits={news['news_count']}"
    )
    social, receipts = compute_social_metrics(
        ticker_row,
        serpapi_key=serpapi_key,
        openai_key=openai_key,
        anthropic_key=anthropic_key,
    )
    social["news_coverage_score"] = int(news["news_coverage_score"])
    social["news_count"] = int(news["news_count"])
    social["news_summary"] = news["news_summary"]
    sources = social.get("social_sources") or {}
    print(
        f"  social(raw): velocity={social['social_velocity']}, intent={social['demand_conviction']}, "
        f"investor={social['investor_chatter_score']}, social_video={social['social_video_score']}, "
        f"demand={social['raw_demand_strength']:.1f}, breadth={social['breadth']}, "
        f"sources={sources}, intent_hits={social['intent_hits']}, receipts={len(receipts)}"
    )

    return {
        "ticker_row": ticker_row,
        "signal_date": signal_date,
        "market": market,
        "social": social,
        "receipts": receipts,
        "has_insider_buy": has_insider_buy,
        "insider_summary": insider_summary,
        "news": news,
    }


def apply_cohort_normalization(gathered: list[dict[str, Any]]) -> None:
    """
    Percentile-normalize Consumer Demand Strength across the batch into ~10–96.
    Buying Interest (demand_conviction) keeps its absolute engagement score so
    mid-tier intent can land near 40–60.

    When intent is thin (cloud Reddit blocks → conviction≈0), do NOT slam the
    residual into velocity (`2*target - 0`), which previously forced velocity≈100
    and locked frontend Buying Buzz at a flat 60 via `0.6v + 0.4d`.
    """
    if not gathered:
        return

    raw_demands = [float(item["social"]["raw_demand_strength"]) for item in gathered]
    scaled_demands = percentile_scale(raw_demands, low=10.0, high=96.0)

    for item, target_demand in zip(gathered, scaled_demands):
        social = item["social"]
        intent_out = clamp(float(social["demand_conviction"]))
        raw_velocity = float(social["social_velocity"])
        if intent_out <= 12:
            # Preserve continuous absolute velocity; gently pull toward cohort target.
            velocity_out = clamp(0.55 * raw_velocity + 0.45 * target_demand)
        else:
            # Solve (velocity + conviction) / 2 ≈ target_demand
            velocity_out = clamp(2 * target_demand - intent_out)
        social["demand_conviction"] = intent_out
        social["social_velocity"] = velocity_out
        social["demand_strength"] = clamp((velocity_out + intent_out) / 2)
        print(
            f"  normalize {item['ticker_row']['ticker']}: "
            f"demand {social['raw_demand_strength']:.1f}→{social['demand_strength']}, "
            f"intent(abs)→{intent_out}, velocity→{velocity_out}"
        )


def persist_ticker(client: Client, item: dict[str, Any]) -> dict[str, Any]:
    ticker_row = item["ticker_row"]
    ticker = ticker_row["ticker"]
    market = item["market"]
    social = item["social"]
    receipts = item["receipts"]
    signal_date = item["signal_date"]

    investor_posts = int(social.get("investor_posts") or 0)
    investor_upvotes = int(social.get("investor_upvotes") or 0)
    investor_chatter_raw = int(social.get("investor_chatter_score") or 0)
    investor_chatter = effective_investor_chatter_score(
        investor_chatter_raw,
        investor_posts,
        investor_upvotes,
        float(market["price_change_30d"] or 0.0),
    )
    news_coverage = int(social.get("news_coverage_score") or 0)
    parity, alpha = compute_parity_and_alpha(
        market["price_change_30d"],
        social["social_velocity"],
        social["demand_conviction"],
        social["breadth"],
        int(ticker_row.get("materiality_score") or 50),
        investor_chatter_score=investor_chatter,
        news_coverage_score=news_coverage,
    )

    current_price = market.get("current_price")
    social_sources = dict(
        social.get("social_sources")
        or {
            "reddit": int(social.get("reddit_posts") or 0),
            "tiktok": 0,
            "instagram": 0,
            "facebook": 0,
            "investor_subs": investor_posts,
            "investor_upvotes": investor_upvotes,
            "trends": 0,
        }
    )
    social_sources["investor_subs"] = investor_posts
    social_sources["investor_upvotes"] = investor_upvotes
    updated_at = datetime.now(tz=timezone.utc).isoformat()
    sparkline = {
        "price": market["price_sparkline"],
        "social_velocity": social["social_sparkline"],
        "current_price": current_price,
        "demand_strength": social.get("demand_strength"),
        "investor_chatter_score": investor_chatter,
        "investor_chatter_score_raw": investor_chatter_raw,
        "investor_upvotes": investor_upvotes,
        "news_coverage_score": news_coverage,
        "news_count": int(social.get("news_count") or 0),
        "news_summary": social.get("news_summary"),
        "social_video_score": int(social.get("social_video_score") or 0),
        "social_sources": social_sources,
        "trend_cluster_ids": trend_cluster_ids_for_ticker(load_trend_clusters(), ticker),
        "updated_at": updated_at,
    }

    signal_row = {
        "signal_date": signal_date,
        "ticker": ticker,
        "price_change_30d": market["price_change_30d"],
        "current_price": current_price,
        "social_velocity": social["social_velocity"],
        "demand_conviction": social["demand_conviction"],
        "investor_chatter_score": investor_chatter,
        "social_sources": social_sources,
        "breadth": social["breadth"],
        "volume_surge": market["volume_surge"],
        "parity_score": parity,
        "alpha_gap_score": alpha,
        "has_insider_buy": item["has_insider_buy"],
        "insider_summary": item["insider_summary"],
        "dark_pool_summary": None,
        "options_summary": None,
        "sparkline_data": sparkline,
    }

    # If the scrape timed out to an empty pool, reuse the newest prior day's proofs
    # so /check never shows All (0) while "Where the buzz is" still has counts.
    consumer_receipts = [
        r for r in receipts if not str(r.get("signal_type") or "").lower().startswith("investor")
    ]
    if not consumer_receipts:
        forwarded = copy_forward_receipts(client, ticker, signal_date)
        if forwarded:
            receipts = forwarded + [
                r for r in receipts if str(r.get("signal_type") or "").lower().startswith("investor")
            ]

    try:
        upsert_daily_signal(client, signal_row)
        replace_receipts(client, signal_date, ticker, receipts)
    except APIError as exc:
        raise SystemExit(f"Supabase write failed for {ticker}: {exc}") from exc
    except Exception as exc:  # noqa: BLE001
        print(f"  ERROR persist receipts/signal {ticker}: {exc}")
        raise SystemExit(f"Supabase write failed for {ticker}: {exc}") from exc

    crowd = is_crowded_investor_wave(
        investor_posts, investor_upvotes, float(market["price_change_30d"] or 0.0)
    )
    chatter_label = (
        "Crowded on WSB"
        if crowd
        else ("Early DD Spotted" if investor_posts >= 1 else "Quiet")
    )
    print(
        f"  upserted {ticker}: demand={social.get('demand_strength')}, "
        f"intent={social['demand_conviction']}, investor={investor_chatter} "
        f"(raw={investor_chatter_raw}, posts={investor_posts}, ups={investor_upvotes}, "
        f"{chatter_label}), α={alpha}, receipts={len(receipts)}"
    )
    return signal_row


def fetch_existing_signal(client: Client, ticker: str, signal_date: str) -> dict[str, Any] | None:
    result = (
        client.table("daily_signals")
        .select("*")
        .eq("ticker", ticker)
        .eq("signal_date", signal_date)
        .limit(1)
        .execute()
    )
    rows = result.data or []
    if rows:
        return rows[0]
    # Fall back to latest row for this ticker so prices-only can refresh without a full social run.
    latest = (
        client.table("daily_signals")
        .select("*")
        .eq("ticker", ticker)
        .order("signal_date", desc=True)
        .limit(1)
        .execute()
    )
    latest_rows = latest.data or []
    return latest_rows[0] if latest_rows else None


def run_prices_only(
    client: Client,
    tickers: list[dict[str, Any]],
    signal_date: str,
    massive_key: str | None = None,
) -> int:
    """Fast intraday pass: batch prices + recalculate parity / priced-in pressure."""
    symbols = [str(row["ticker"]).upper() for row in tickers]
    print(f"Prices-only mode for {len(symbols)} ticker(s) on {signal_date}")
    bars_by_ticker = batch_fetch_bars_yfinance(symbols, period="1mo")
    updated_at = datetime.now(tz=timezone.utc).isoformat()
    written = 0
    skipped = 0

    for row in tickers:
        ticker = str(row["ticker"]).upper()
        bars, _source = fetch_bars(ticker, massive_key, prefetched=bars_by_ticker.get(ticker) or [])
        market = compute_market_metrics(bars)
        ok, reason = passes_liquidity_guardrail(market)
        if not ok:
            print(f"  skip {ticker}: {reason}")
            skipped += 1
            continue

        existing = fetch_existing_signal(client, ticker, signal_date)
        # Bootstrap brand-new tickers (e.g. COST) so prices-only still writes a live quote.
        if not existing:
            existing = {
                "social_velocity": 0,
                "demand_conviction": 0,
                "breadth": 0,
                "investor_chatter_score": 0,
                "has_insider_buy": False,
                "insider_summary": None,
                "dark_pool_summary": None,
                "options_summary": None,
                "social_sources": {
                    "reddit": 0,
                    "tiktok": 0,
                    "instagram": 0,
                    "facebook": 0,
                    "investor_subs": 0,
                    "trends": 0,
                },
                "sparkline_data": {},
            }
            print(f"  bootstrap {ticker}: no prior social row — writing prices-only seed")

        spark = dict(existing.get("sparkline_data") or {})
        social_velocity = int(existing.get("social_velocity") or 0)
        demand_conviction = int(existing.get("demand_conviction") or 0)
        breadth = int(existing.get("breadth") or 0)
        investor_chatter = existing.get("investor_chatter_score")
        if investor_chatter is None:
            investor_chatter = spark.get("investor_chatter_score") or 0
        investor_chatter = int(investor_chatter or 0)
        news_coverage = int(spark.get("news_coverage_score") or 0)

        parity, alpha = compute_parity_and_alpha(
            market["price_change_30d"],
            social_velocity,
            demand_conviction,
            breadth,
            int(row.get("materiality_score") or 50),
            investor_chatter_score=investor_chatter,
            news_coverage_score=news_coverage,
        )

        spark["price"] = market["price_sparkline"]
        spark["current_price"] = market.get("current_price")
        spark["investor_chatter_score"] = investor_chatter
        spark["news_coverage_score"] = news_coverage
        spark["updated_at"] = updated_at

        signal_row = {
            "signal_date": signal_date,
            "ticker": ticker,
            "price_change_30d": market["price_change_30d"],
            "current_price": market.get("current_price"),
            "social_velocity": social_velocity,
            "demand_conviction": demand_conviction,
            "investor_chatter_score": investor_chatter,
            "social_sources": existing.get("social_sources") or spark.get("social_sources"),
            "breadth": breadth,
            "volume_surge": market["volume_surge"],
            "parity_score": parity,
            "alpha_gap_score": alpha,
            "has_insider_buy": existing.get("has_insider_buy"),
            "insider_summary": existing.get("insider_summary"),
            "dark_pool_summary": existing.get("dark_pool_summary"),
            "options_summary": existing.get("options_summary"),
            "sparkline_data": spark,
        }
        # Drop null social_sources so we don't wipe the column with None when missing.
        if signal_row["social_sources"] is None:
            signal_row.pop("social_sources", None)

        try:
            upsert_daily_signal(client, signal_row)
            written += 1
            price_label = (
                f"${market['current_price']:.2f}" if market.get("current_price") is not None else "n/a"
            )
            print(
                f"  updated {ticker}: price={price_label}, Δ30d={market['price_change_30d']:.2%}, "
                f"parity={parity}"
            )
        except Exception as exc:  # noqa: BLE001
            print(f"  ERROR {ticker}: {exc}")

    print(f"\nPrices-only done. Updated {written} row(s), skipped {skipped}. updated_at={updated_at}")
    return 0 if written else 1


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run Undercurrent daily signal pipeline")
    parser.add_argument(
        "--tickers",
        nargs="*",
        default=None,
        help="Optional ticker subset (default: test batch of 10)",
    )
    parser.add_argument(
        "--test",
        action="store_true",
        help="Quick 5-ticker multi-platform verification batch",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Process every ticker in Supabase tickers table",
    )
    parser.add_argument(
        "--mode",
        choices=["full", "prices-only"],
        default="full",
        help="full = social+receipts; prices-only = batch prices + pricedIn refresh",
    )
    return parser.parse_args()


_TREND_CLUSTERS_CACHE: list[dict[str, Any]] | None = None


def load_trend_clusters() -> list[dict[str, Any]]:
    """Cultural Trend Clusters (Trend → Tickers) used by the discovery homepage."""
    global _TREND_CLUSTERS_CACHE
    if _TREND_CLUSTERS_CACHE is not None:
        return _TREND_CLUSTERS_CACHE
    if not TREND_CLUSTERS_PATH.exists():
        print(f"WARNING: missing trend clusters at {TREND_CLUSTERS_PATH}")
        _TREND_CLUSTERS_CACHE = []
        return _TREND_CLUSTERS_CACHE
    raw = json.loads(TREND_CLUSTERS_PATH.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise SystemExit(f"trend_clusters.json must be a list, got {type(raw).__name__}")
    _TREND_CLUSTERS_CACHE = raw
    return _TREND_CLUSTERS_CACHE


def summarize_trend_clusters(clusters: list[dict[str, Any]], tickers: list[dict[str, Any]]) -> None:
    universe = {str(row.get("ticker") or "").upper() for row in tickers if row.get("ticker")}
    print(f"Cultural Trend Clusters: {len(clusters)} theme(s)")
    for cluster in clusters:
        cid = str(cluster.get("id") or "?")
        label = str(cluster.get("shortLabel") or cluster.get("label") or cid)
        benefit = [str(t).upper() for t in (cluster.get("tickers") or [])]
        harmed = [str(t).upper() for t in (cluster.get("harmedTickers") or [])]
        known = [t for t in benefit + harmed if t in universe]
        missing = [t for t in benefit + harmed if t and t not in universe]
        print(
            f"  · {label}: {len(known)} mapped"
            + (f" · missing {', '.join(missing)}" if missing else "")
        )


def trend_cluster_ids_for_ticker(clusters: list[dict[str, Any]], ticker: str) -> list[str]:
    upper = ticker.upper()
    ids: list[str] = []
    for cluster in clusters:
        benefit = {str(t).upper() for t in (cluster.get("tickers") or [])}
        harmed = {str(t).upper() for t in (cluster.get("harmedTickers") or [])}
        if upper in benefit or upper in harmed:
            cid = str(cluster.get("id") or "").strip()
            if cid:
                ids.append(cid)
    return ids


def main() -> int:
    args = parse_args()
    env = load_env()
    client = get_client(str(env["SUPABASE_URL"]), str(env["SUPABASE_SECRET_KEY"]))
    massive_key = env["MASSIVE_API_KEY"]
    serpapi_key = env.get("SERPAPI_KEY")
    openai_key = env.get("OPENAI_API_KEY")
    anthropic_key = env.get("ANTHROPIC_API_KEY")
    trend_clusters = load_trend_clusters()
    print("Purging unqualified receipt noise from Supabase…")
    purge_unqualified_receipts(client)

    if args.all:
        only = None
    elif args.test:
        only = QUICK_TEST_TICKERS
        print(f"Quick test batch: {', '.join(only)}")
    elif args.tickers:
        # Accept `--tickers HAS ULTA` or `--tickers HAS,ULTA,SONO`.
        only = [
            part.strip().upper()
            for raw in args.tickers
            for part in str(raw).split(",")
            if part.strip()
        ]
    else:
        only = DEFAULT_TEST_TICKERS
        print(f"Test batch: {', '.join(only)}")

    tickers = fetch_tickers(client, only)
    signal_date = date.today().isoformat()
    summarize_trend_clusters(trend_clusters, tickers)

    if args.mode == "prices-only":
        return run_prices_only(client, tickers, signal_date, massive_key=massive_key)

    print(f"Processing {len(tickers)} ticker(s) for signal_date={signal_date}")
    symbols = [str(row["ticker"]).upper() for row in tickers]
    if massive_key:
        print("Primary market engine: Massive aggregates (+ yfinance fallback cache)…")
        # Prefetch yfinance once so Massive 502/timeouts don't serialize slow per-ticker history.
        bars_by_ticker = batch_fetch_bars_yfinance(symbols, period="1mo")
    else:
        print("MASSIVE_API_KEY unset — batch yfinance prices before social pass…")
        bars_by_ticker = batch_fetch_bars_yfinance(symbols, period="1mo")
    print(
        "Pass 1/2: gather market + news + consumer social + investor crowding"
        + (" + TikTok/IG/FB (SerpApi)" if serpapi_key else " + TikTok/IG/FB (DDGS fallback)")
        + "…"
    )

    gathered: list[dict[str, Any]] = []
    print(f"  Parallel gather with ThreadPoolExecutor(max_workers={PIPELINE_MAX_WORKERS})…")
    with ThreadPoolExecutor(max_workers=PIPELINE_MAX_WORKERS) as pool:
        futures = {
            pool.submit(
                gather_ticker,
                row,
                massive_key,
                signal_date,
                serpapi_key,
                bars_by_ticker.get(str(row["ticker"]).upper()),
                openai_key,
                anthropic_key,
            ): row
            for row in tickers
        }
        for fut in as_completed(futures):
            row = futures[fut]
            try:
                item = fut.result()
                if item is not None:
                    gathered.append(item)
            except SystemExit:
                raise
            except Exception as exc:  # noqa: BLE001
                print(f"  ERROR {row.get('ticker')}: {exc}")

    print(f"\nPass 2/2: percentile-normalize Consumer Demand Strength across {len(gathered)} ticker(s)…")
    apply_cohort_normalization(gathered)

    results = []
    for item in gathered:
        try:
            results.append(persist_ticker(client, item))
        except SystemExit:
            raise
        except Exception as exc:  # noqa: BLE001
            print(f"  ERROR persist {item['ticker_row'].get('ticker')}: {exc}")

    print(f"\nDone. Wrote {len(results)} daily_signals row(s) for {signal_date}.")
    if results:
        preview = ", ".join(
            f"{r['ticker']}(α={r['alpha_gap_score']}, v={r['social_velocity']}, "
            f"intent={r['demand_conviction']}, inv={r.get('investor_chatter_score', 0)})"
            for r in results[:8]
        )
        print(f"Preview: {preview}")
        demands = sorted(
            (r["social_velocity"] + r["demand_conviction"]) / 2 for r in results
        )
        if demands:
            print(
                f"Demand strength range: {demands[0]:.0f}–{demands[-1]:.0f} "
                f"(median {demands[len(demands)//2]:.0f})"
            )
    if not massive_key:
        print(
            "\nNext: set MASSIVE_API_KEY=... in .env for Massive aggregates, news, and Form 4 coverage "
            "(yfinance fallback already used for prices/news)."
        )
    if not serpapi_key:
        print(
            "Tip: add SERPAPI_KEY=... to .env for Google-backed TikTok/Instagram/Facebook discovery "
            "(DDGS fallback already ran if duckduckgo-search is installed)."
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
