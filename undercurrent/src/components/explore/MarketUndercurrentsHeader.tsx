export function MarketUndercurrentsHeader() {
    return (
        <header className="mb-6">
            <h1 className="font-serif text-display-xs font-semibold text-primary">Market Undercurrents</h1>
            <p className="mt-2 max-w-3xl text-md text-tertiary">
                Select a market theme and strategy to shape the chart below. Each strategy changes the{" "}
                <span className="font-semibold text-utility-brand-600">X axis</span>,{" "}
                <span className="font-semibold text-utility-green-600">Y axis</span>, and{" "}
                <span className="font-semibold text-utility-purple-600">bubble size</span>
                —revealing new signals and relationships.
            </p>
        </header>
    );
}
