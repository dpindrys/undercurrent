#!/usr/bin/env python3
"""Populate daily_signals + receipts from market and social data."""

from __future__ import annotations

import argparse
import os
import re
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx
from dotenv import load_dotenv
from postgrest.exceptions import APIError
from supabase import Client, create_client

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TEST_TICKERS = ["ELF", "CELH", "ONON", "CAVA", "DUOL", "ASTS", "RKLB", "DECK", "WING", "RBLX"]
REDDIT_SLEEP_SEC = 1.5
USER_AGENT = "undercurrent-pipeline/1.0 (social-arbitrage research; local)"
HIGH_INTENT_PATTERNS = [
    r"\bsold[\s-]?out\b",
    r"\brestock\b",
    r"\bbought\b",
    r"\bordered\b",
    r"\bswitched\b",
    r"\bupgraded\b",
    r"\bwaitlist\b",
    r"\bout of stock\b",
    r"\bnotify me\b",
    r"\bback[\s-]?order\b",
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
]
MASSIVE_BASE = "https://api.massive.com"
_HAS_CURRENT_PRICE_COLUMN: bool | None = None


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> int:
    return int(round(max(low, min(high, value))))


def normalize_series(values: list[float]) -> list[int]:
    if not values:
        return []
    lo, hi = min(values), max(values)
    if hi <= lo:
        return [50 for _ in values]
    return [clamp((v - lo) / (hi - lo) * 100) for v in values]


def load_env() -> dict[str, str | None]:
    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT / ".env.local", override=True)

    url = (os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
    key = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""
    massive = os.getenv("MASSIVE_API_KEY") or ""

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

    return {"SUPABASE_URL": url, "SUPABASE_SECRET_KEY": key, "MASSIVE_API_KEY": massive or None}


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


def fetch_bars_massive(ticker: str, api_key: str, days: int = 40) -> list[dict[str, Any]]:
    end = date.today()
    start = end - timedelta(days=days)
    url = f"{MASSIVE_BASE}/v2/aggs/ticker/{ticker}/range/1/day/{start.isoformat()}/{end.isoformat()}"
    params = {"adjusted": "true", "sort": "asc", "limit": 50000, "apiKey": api_key}
    with httpx.Client(timeout=30.0) as http:
        resp = http.get(url, params=params)
        resp.raise_for_status()
        payload = resp.json()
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


def fetch_bars_yfinance(ticker: str, days: int = 45) -> list[dict[str, Any]]:
    import yfinance as yf

    frame = yf.Ticker(ticker).history(period=f"{days}d", auto_adjust=True)
    if frame is None or frame.empty:
        return []
    bars = []
    for idx, row in frame.iterrows():
        bars.append(
            {
                "date": idx.date().isoformat(),
                "close": float(row["Close"]),
                "volume": float(row.get("Volume") or 0),
            }
        )
    return bars


def fetch_bars(ticker: str, massive_key: str | None) -> tuple[list[dict[str, Any]], str]:
    if massive_key:
        try:
            bars = fetch_bars_massive(ticker, massive_key)
            if bars:
                return bars, "massive"
        except Exception as exc:  # noqa: BLE001
            print(f"  [{ticker}] Massive bars failed ({exc}); falling back to yfinance")
    bars = fetch_bars_yfinance(ticker)
    return bars, "yfinance"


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
        }

    window = bars[-30:] if len(bars) >= 30 else bars
    first_close = window[0]["close"]
    last_close = window[-1]["close"]
    price_change = ((last_close - first_close) / first_close) if first_close else 0.0

    volumes = [b["volume"] for b in window]
    avg_30 = sum(volumes) / len(volumes) if volumes else 0.0
    last_7 = volumes[-7:] if len(volumes) >= 7 else volumes
    avg_7 = sum(last_7) / len(last_7) if last_7 else 0.0
    ratio = (avg_7 / avg_30) if avg_30 else 1.0
    # 0.5x → 0, 1.0x → ~33, 2.0x → 100
    volume_surge = clamp((ratio - 0.5) / 1.5 * 100)

    closes = [b["close"] for b in window]
    return {
        "price_change_30d": round(price_change, 6),
        "current_price": round(float(last_close), 4),
        "volume_surge": volume_surge,
        "price_sparkline": normalize_series(closes),
        "closes": closes,
        "volumes": volumes,
    }


def is_complaint_post(text: str) -> bool:
    lower = text.lower()
    return any(re.search(pat, lower) for pat in COMPLAINT_PATTERNS)


def fetch_insider_activity(ticker: str, massive_key: str | None) -> tuple[bool, str]:
    if not massive_key:
        return False, "SEC Form 4 insider feed pending"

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
    try:
        with httpx.Client(timeout=30.0) as http:
            resp = http.get(url, params=params)
            if resp.status_code >= 400:
                return False, f"Insider lookup failed ({resp.status_code})"
            payload = resp.json()
    except Exception as exc:  # noqa: BLE001
        return False, f"Insider lookup error: {exc}"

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
    if re.search(r"bought|ordered|upgraded|subscription|premium", lower):
        return "Purchase Intent"
    if re.search(r"line|wait|crowded|traffic", lower):
        return "Traffic Signal"
    return "Social Signal"


def _posts_from_reddit_listing(children: list[dict[str, Any]], subreddit: str, keyword: str) -> list[dict[str, Any]]:
    posts: list[dict[str, Any]] = []
    for child in children:
        data = child.get("data") or child
        title = (data.get("title") or "").strip()
        selftext = (data.get("selftext") or "").strip()
        quote = title if title else selftext[:280]
        if not quote:
            continue
        permalink = data.get("permalink") or ""
        url = data.get("url") or ""
        if permalink and not permalink.startswith("http"):
            url = f"https://www.reddit.com{permalink}"
        elif not url and data.get("id"):
            url = f"https://www.reddit.com/comments/{data['id']}"
        posts.append(
            {
                "quote_text": quote[:500],
                "url": url,
                "source": f"r/{subreddit}",
                "score": int(data.get("score") or data.get("ups") or 0),
                "created_utc": float(data.get("created_utc") or 0),
                "signal_type": classify_signal(f"{title}\n{selftext}"),
                "keyword": keyword,
                "body": f"{title}\n{selftext}".lower(),
            }
        )
    return posts


def reddit_search_official(subreddit: str, keyword: str) -> list[dict[str, Any]]:
    url = f"https://www.reddit.com/r/{subreddit}/search.json"
    params = {
        "q": keyword,
        "restrict_sr": "1",
        "t": "month",
        "sort": "new",
        "limit": "25",
    }
    headers = {"User-Agent": USER_AGENT}
    with httpx.Client(timeout=30.0, headers=headers, follow_redirects=True) as http:
        resp = http.get(url, params=params)
        time.sleep(REDDIT_SLEEP_SEC)
        if resp.status_code == 429:
            time.sleep(5)
            resp = http.get(url, params=params)
            time.sleep(REDDIT_SLEEP_SEC)
        if resp.status_code >= 400 or "application/json" not in (resp.headers.get("content-type") or ""):
            return []
        payload = resp.json()
    children = ((payload.get("data") or {}).get("children")) or []
    return _posts_from_reddit_listing(children, subreddit, keyword)


def reddit_search_arctic(subreddit: str, keyword: str) -> list[dict[str, Any]]:
    """Fallback when Reddit.com blocks datacenter IPs (403)."""
    url = "https://arctic-shift.photon-reddit.com/api/posts/search"
    after = int((datetime.now(tz=timezone.utc) - timedelta(days=30)).timestamp())
    params = {
        "subreddit": subreddit,
        "query": keyword,
        "after": after,
        "limit": 25,
        "sort": "desc",
    }
    try:
        with httpx.Client(timeout=45.0, headers={"User-Agent": USER_AGENT}) as http:
            resp = http.get(url, params=params)
            time.sleep(0.4)
            if resp.status_code >= 400:
                return []
            payload = resp.json()
    except Exception:  # noqa: BLE001
        return []

    rows = payload.get("data") or []
    if not isinstance(rows, list):
        return []
    return _posts_from_reddit_listing(rows, subreddit, keyword)


def reddit_search(subreddit: str, keyword: str) -> list[dict[str, Any]]:
    posts = reddit_search_official(subreddit, keyword)
    if posts:
        return posts
    return reddit_search_arctic(subreddit, keyword)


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
    try:
        # Avoid retries= kwargs — breaks on urllib3 v2 (method_whitelist removed).
        pytrends = TrendReq(hl="en-US", tz=360)
        pytrends.build_payload(terms, timeframe="today 1-m")
        frame = pytrends.interest_over_time()
        time.sleep(1.0)
        if frame is None or frame.empty:
            return []
        value_cols = [c for c in frame.columns if c != "isPartial"]
        series = frame[value_cols].mean(axis=1).tolist()
        return [float(v) for v in series]
    except Exception as exc:  # noqa: BLE001
        print(f"  Google Trends failed ({exc})")
        return []


def compute_social_metrics(
    ticker_row: dict[str, Any],
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    keywords = list(ticker_row.get("keywords") or [])[:3]
    subreddits = list(ticker_row.get("subreddits") or [])[:2]
    all_posts: list[dict[str, Any]] = []
    active_subs: set[str] = set()
    intent_hits = 0
    mention_score = 0.0

    for sub in subreddits:
        for keyword in keywords:
            posts = reddit_search(sub, keyword)
            if posts:
                active_subs.add(sub)
            for post in posts:
                all_posts.append(post)
                mention_score += 1 + min(post["score"], 50) / 10.0
                if any(re.search(pat, post["body"]) for pat in HIGH_INTENT_PATTERNS):
                    intent_hits += 1

    trends = fetch_google_trends(keywords)
    trend_avg = sum(trends) / len(trends) if trends else 0.0

    # Social velocity: blend Reddit mention intensity + Trends interest.
    reddit_component = clamp(mention_score * 4)
    trends_component = clamp(trend_avg)
    social_velocity = clamp(0.65 * reddit_component + 0.35 * trends_component)

    breadth = clamp(
        (len(active_subs) / max(len(subreddits), 1)) * 55
        + (1 if trends else 0) * 25
        + min(len(all_posts), 20) * 1.0
    )

    intent_ratio = intent_hits / max(len(all_posts), 1)
    demand_conviction = clamp(intent_ratio * 70 + min(intent_hits, 12) * 2.5 + (15 if intent_hits else 0))

    # Top receipts: exclude complaint/support posts; prefer high-intent, then score.
    proof_posts = [p for p in all_posts if not is_complaint_post(p["quote_text"]) and not is_complaint_post(p["body"])]
    ranked = sorted(
        proof_posts,
        key=lambda p: (
            1 if any(re.search(pat, p["body"]) for pat in HIGH_INTENT_PATTERNS) else 0,
            p["score"],
            p["created_utc"],
        ),
        reverse=True,
    )
    deduped: list[dict[str, Any]] = []
    seen_quotes: set[str] = set()
    for post in ranked:
        key = post["quote_text"].lower()
        if key in seen_quotes:
            continue
        seen_quotes.add(key)
        deduped.append(post)
        if len(deduped) >= 4:
            break

    social_spark = normalize_series(trends) if trends else normalize_series(
        [float(p["score"]) for p in sorted(all_posts, key=lambda p: p["created_utc"])][-30:]
    )

    return (
        {
            "social_velocity": social_velocity,
            "breadth": breadth,
            "demand_conviction": demand_conviction,
            "social_sparkline": social_spark,
            "reddit_posts": len(all_posts),
            "intent_hits": intent_hits,
        },
        deduped,
    )


def compute_parity_and_alpha(
    price_change_30d: float,
    social_velocity: int,
    demand_conviction: int,
    breadth: int,
    materiality_score: int,
) -> tuple[int, int]:
    runup_score = clamp(abs(price_change_30d) * 200)  # 50% move → 100
    parity = clamp(0.55 * runup_score + 0.25 * (100 - social_velocity) + 0.20 * (100 - demand_conviction))
    unpriced = 100 - runup_score
    alpha = clamp(
        0.30 * social_velocity
        + 0.25 * demand_conviction
        + 0.20 * unpriced
        + 0.15 * breadth
        + 0.10 * materiality_score
    )
    return parity, alpha


# ── Persist ──────────────────────────────────────────────────────────────────


def upsert_daily_signal(client: Client, row: dict[str, Any]) -> None:
    global _HAS_CURRENT_PRICE_COLUMN
    payload = dict(row)
    if _HAS_CURRENT_PRICE_COLUMN is False:
        payload.pop("current_price", None)

    try:
        client.table("daily_signals").upsert(payload, on_conflict="signal_date,ticker").execute()
        if "current_price" in payload:
            _HAS_CURRENT_PRICE_COLUMN = True
        return
    except APIError as exc:
        message = str(exc).lower()
        if "current_price" in payload and ("current_price" in message or "pgrst204" in message or "schema cache" in message):
            print(
                "  note: daily_signals.current_price column missing — storing price in sparkline_data only. "
                "Run: ALTER TABLE daily_signals ADD COLUMN IF NOT EXISTS current_price numeric;"
            )
            _HAS_CURRENT_PRICE_COLUMN = False
            payload.pop("current_price", None)
            client.table("daily_signals").upsert(payload, on_conflict="signal_date,ticker").execute()
            return
        raise


def replace_receipts(client: Client, signal_date: str, ticker: str, receipts: list[dict[str, Any]]) -> None:
    client.table("receipts").delete().eq("signal_date", signal_date).eq("ticker", ticker).execute()
    if not receipts:
        return
    payload = [
        {
            "signal_date": signal_date,
            "ticker": ticker,
            "signal_type": r["signal_type"],
            "source": r["source"],
            "quote_text": r["quote_text"],
            "url": r.get("url") or None,
        }
        for r in receipts
    ]
    client.table("receipts").insert(payload).execute()


def process_ticker(
    client: Client,
    ticker_row: dict[str, Any],
    massive_key: str | None,
    signal_date: str,
) -> dict[str, Any]:
    ticker = ticker_row["ticker"]
    print(f"\n→ {ticker}")

    bars, source = fetch_bars(ticker, massive_key)
    market = compute_market_metrics(bars)
    price_label = f"${market['current_price']:.2f}" if market.get("current_price") is not None else "n/a"
    print(
        f"  market via {source}: price={price_label}, Δ30d={market['price_change_30d']:.2%}, "
        f"vol_surge={market['volume_surge']}, bars={len(bars)}"
    )

    has_insider_buy, insider_summary = fetch_insider_activity(ticker, massive_key)
    social, receipts = compute_social_metrics(ticker_row)
    print(
        f"  social: velocity={social['social_velocity']}, conviction={social['demand_conviction']}, "
        f"breadth={social['breadth']}, posts={social['reddit_posts']}, receipts={len(receipts)}"
    )

    parity, alpha = compute_parity_and_alpha(
        market["price_change_30d"],
        social["social_velocity"],
        social["demand_conviction"],
        social["breadth"],
        int(ticker_row.get("materiality_score") or 50),
    )

    current_price = market.get("current_price")
    sparkline = {
        "price": market["price_sparkline"],
        "social_velocity": social["social_sparkline"],
        "current_price": current_price,
    }

    signal_row = {
        "signal_date": signal_date,
        "ticker": ticker,
        "price_change_30d": market["price_change_30d"],
        "current_price": current_price,
        "social_velocity": social["social_velocity"],
        "demand_conviction": social["demand_conviction"],
        "breadth": social["breadth"],
        "volume_surge": market["volume_surge"],
        "parity_score": parity,
        "alpha_gap_score": alpha,
        "has_insider_buy": has_insider_buy,
        "insider_summary": insider_summary,
        "dark_pool_summary": None,
        "options_summary": None,
        "sparkline_data": sparkline,
    }

    try:
        upsert_daily_signal(client, signal_row)
        replace_receipts(client, signal_date, ticker, receipts)
    except APIError as exc:
        raise SystemExit(f"Supabase write failed for {ticker}: {exc}") from exc

    print(f"  upserted daily_signals + {len(receipts)} receipts (alpha={alpha}, parity={parity})")
    return signal_row


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run Undercurrent daily signal pipeline")
    parser.add_argument(
        "--tickers",
        nargs="*",
        default=None,
        help="Optional ticker subset (default: test batch of 10)",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Process every ticker in Supabase tickers table",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    env = load_env()
    client = get_client(str(env["SUPABASE_URL"]), str(env["SUPABASE_SECRET_KEY"]))
    massive_key = env["MASSIVE_API_KEY"]

    if args.all:
        only = None
    elif args.tickers:
        only = [t.upper() for t in args.tickers]
    else:
        only = DEFAULT_TEST_TICKERS
        print(f"Test batch: {', '.join(only)}")

    tickers = fetch_tickers(client, only)
    signal_date = date.today().isoformat()
    print(f"Processing {len(tickers)} ticker(s) for signal_date={signal_date}")

    results = []
    for row in tickers:
        try:
            results.append(process_ticker(client, row, massive_key, signal_date))
        except SystemExit:
            raise
        except Exception as exc:  # noqa: BLE001
            print(f"  ERROR {row.get('ticker')}: {exc}")

    print(f"\nDone. Wrote {len(results)} daily_signals row(s) for {signal_date}.")
    if results:
        preview = ", ".join(
            f"{r['ticker']}(α={r['alpha_gap_score']}, v={r['social_velocity']})" for r in results[:8]
        )
        print(f"Preview: {preview}")
    if not massive_key:
        print(
            "\nNext: add MASSIVE_API_KEY=... to .env for Massive aggregates + Form 4 insider coverage."
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
