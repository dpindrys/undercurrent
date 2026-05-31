import { BarChartSquare02, Dataflow03, Activity } from "@untitledui/icons";
import type { Strategy } from "@/src/types/strategy";
import { METRIC_DESCRIPTIONS, METRIC_SHORT_LABELS } from "@/src/lib/metrics";
import { cx } from "@/utils/cx";

interface SignalsPanelProps {
    strategy: Strategy;
}

const SIGNAL_STYLES = {
    x: {
        bg: "bg-utility-brand-50",
        icon: "text-utility-brand-600",
        Icon: Dataflow03,
    },
    y: {
        bg: "bg-utility-green-50",
        icon: "text-utility-green-600",
        Icon: Activity,
    },
    bubble: {
        bg: "bg-utility-purple-50",
        icon: "text-utility-purple-600",
        Icon: BarChartSquare02,
    },
} as const;

export function SignalsPanel({ strategy }: SignalsPanelProps) {
    const signals = [
        {
            key: "x" as const,
            label: "X Axis",
            metric: strategy.xAxis,
        },
        {
            key: "y" as const,
            label: "Y Axis",
            metric: strategy.yAxis,
        },
        {
            key: "bubble" as const,
            label: "Bubble Size",
            metric: strategy.bubbleSize,
        },
    ];

    return (
        <section>
            <div className="mb-4">
                <h3 className="text-md font-semibold text-primary">Signals</h3>
                <p className="text-sm text-tertiary">How this strategy shapes the chart</p>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                {signals.map((signal) => {
                    const style = SIGNAL_STYLES[signal.key];
                    const Icon = style.Icon;

                    return (
                        <div
                            key={signal.key}
                            className={cx("rounded-xl p-4 ring-1 ring-secondary", style.bg)}
                        >
                            <p className="text-xs font-semibold text-quaternary">{signal.label}</p>
                            <div className="mt-3 flex items-start gap-3">
                                <div className="rounded-lg bg-primary p-2 ring-1 ring-secondary">
                                    <Icon className={cx("size-5 stroke-[2px]", style.icon)} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-primary">
                                        {METRIC_SHORT_LABELS[signal.metric]}
                                    </p>
                                    <p className="mt-1 text-sm text-tertiary">
                                        {METRIC_DESCRIPTIONS[signal.metric]}
                                    </p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
