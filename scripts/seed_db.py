#!/usr/bin/env python3
"""Upsert Social Arbitrage tickers from scripts/tickers.json into Supabase."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv
from postgrest.exceptions import APIError
from supabase import Client, create_client

ROOT = Path(__file__).resolve().parents[1]
TICKERS_PATH = Path(__file__).resolve().parent / "tickers.json"


def load_env() -> tuple[str, str]:
    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT / ".env.local", override=True)

    url = (os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
    key = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""

    if not url or not key:
        missing = [
            name
            for name, value in (
                ("SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)", url),
                ("SUPABASE_SECRET_KEY", key),
            )
            if not value
        ]
        raise SystemExit(f"Missing required env vars: {', '.join(missing)}")

    host = urlparse(url).hostname or ""
    if host in {"supabase.co", "www.supabase.co", "supabase.com", "www.supabase.com"}:
        raise SystemExit(
            "SUPABASE_URL must be your project URL (https://<project-ref>.supabase.co), "
            f"not {url}."
        )

    if not host.endswith(".supabase.co"):
        print(f"Warning: unusual Supabase host '{host}'. Expected *.supabase.co")

    return url, key


def load_tickers() -> list[dict]:
    if not TICKERS_PATH.exists():
        raise SystemExit(f"Missing ticker seed file: {TICKERS_PATH}")

    with TICKERS_PATH.open(encoding="utf-8") as handle:
        payload = json.load(handle)

    if not isinstance(payload, list) or not payload:
        raise SystemExit("tickers.json must be a non-empty JSON array")

    required = {
        "ticker",
        "company",
        "category",
        "keywords",
        "subreddits",
        "materiality",
        "materiality_score",
    }
    for index, row in enumerate(payload):
        missing = required - set(row)
        if missing:
            raise SystemExit(f"Row {index} missing fields: {sorted(missing)}")

    return payload


def seed(client: Client, rows: list[dict]) -> None:
    try:
        result = client.table("tickers").upsert(rows, on_conflict="ticker").execute()
    except APIError as exc:
        raise SystemExit(f"Supabase upsert failed: {exc}") from exc

    if not isinstance(result.data, list):
        raise SystemExit(
            "Unexpected Supabase response (expected a list of rows). "
            "Check SUPABASE_URL and that the tickers table exists."
        )

    print(f"Upserted {len(result.data)} ticker(s) into tickers")
    preview = ", ".join(row.get("ticker", "?") for row in result.data[:8])
    if preview:
        print(f"Preview: {preview}{'…' if len(result.data) > 8 else ''}")


def main() -> int:
    url, key = load_env()
    rows = load_tickers()
    print(f"Seeding {len(rows)} tickers → {url}")

    client = create_client(url, key)
    seed(client, rows)
    return 0


if __name__ == "__main__":
    sys.exit(main())
