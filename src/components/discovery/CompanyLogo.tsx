"use client";

import { useEffect, useState } from "react";
import { resolveTickerDomain } from "@/src/data/tickerDomains";
import { cx } from "@/utils/cx";

type LogoSource = "clearbit" | "google" | "monogram";

function clearbitLogoUrl(domain: string): string {
    return `https://logo.clearbit.com/${domain}`;
}

function googleFaviconUrl(domain: string): string {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

interface CompanyLogoProps {
    ticker: string;
    company: string;
    domain?: string | null;
    className?: string;
    size?: number;
}

/**
 * Circular brand logo with Clearbit → Google favicon → monogram fallbacks.
 */
export function CompanyLogo({
    ticker,
    company,
    domain,
    className,
    size = 40,
}: CompanyLogoProps) {
    const resolved = resolveTickerDomain(ticker, domain);
    const [source, setSource] = useState<LogoSource>(resolved ? "clearbit" : "monogram");
    const monogram = ticker.slice(0, 2).toUpperCase();

    useEffect(() => {
        setSource(resolved ? "clearbit" : "monogram");
    }, [resolved, ticker]);

    const src =
        source === "clearbit" && resolved
            ? clearbitLogoUrl(resolved)
            : source === "google" && resolved
              ? googleFaviconUrl(resolved)
              : null;

    return (
        <div
            className={cx(
                "flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white",
                className,
            )}
            style={{ width: size, height: size }}
            title={company}
            aria-hidden="true"
        >
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote logo CDN with multi-stage onError fallback
                <img
                    key={`${ticker}-${source}-${resolved}`}
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => {
                        if (source === "clearbit") setSource("google");
                        else setSource("monogram");
                    }}
                />
            ) : (
                <span className="text-sm font-bold text-slate-800">{monogram}</span>
            )}
        </div>
    );
}
