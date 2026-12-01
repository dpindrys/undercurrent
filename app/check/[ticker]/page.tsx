import type { Metadata } from "next";
import { CheckTickerPage } from "@/src/components/discovery/CheckTickerPage";

interface PageProps {
    params: Promise<{ ticker: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { ticker } = await params;
    const upper = ticker.toUpperCase();
    return {
        title: `${upper} — Is it priced in yet? · Undercurrent`,
        description: `Check whether consumer buzz around ${upper} is already priced into the stock.`,
    };
}

export default async function CheckPage({ params }: PageProps) {
    const { ticker } = await params;
    return <CheckTickerPage ticker={ticker} />;
}
