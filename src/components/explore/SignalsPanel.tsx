import { BarChartSquare02, Dataflow03, Activity } from "@untitledui/icons";
import { MetricHelpLabel } from "@/src/components/explore/MetricHelpLabel";
import type { Strategy } from "@/src/types/strategy";
import { METRIC_DESCRIPTIONS, METRIC_HELP, METRIC_SHORT_LABELS } from "@/src/lib/metrics";
import { cx } from "@/utils/cx";

interface SignalsPanelProps {
    strategy: Strategy;
}

const SIGNAL_STYLES = {
    x: {
        bg: "bg-utility-brand-50",
        icon: "text-utility-brand-700",
        Icon: Dataflow03,
    },
    y: {
        bg: "bg-utility-green-50",
        icon: "text-utility-green-700",
        Icon: Activity,
    },
    bubble: {
        bg: "bg-utility-purple-50",
        icon: "text-utility-purple-700",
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
                <p className="text-sm text-secondary">How this playbook lens shapes the chart</p>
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
                            <p className="text-xs font-semibold text-secondary">{signal.label}</p>
                            <div className="mt-3 flex items-start gap-3">
                                <div className="rounded-lg bg-primary p-2 ring-1 ring-secondary">
                                    <Icon className={cx("size-5 stroke-[2px]", style.icon)} aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <MetricHelpLabel
                                        label={METRIC_SHORT_LABELS[signal.metric]}
                                        help={METRIC_HELP[signal.metric]}
                                        className="text-sm font-semibold text-primary"
                                    />
                                    <p className="mt-1 text-sm text-secondary">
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
