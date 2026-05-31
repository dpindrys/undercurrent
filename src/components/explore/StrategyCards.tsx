"use client";

import { cx } from "@/utils/cx";
import type { StrategyWithIcon } from "@/src/data";

interface StrategyCardsProps {
    strategies: StrategyWithIcon[];
    selectedStrategyId: string;
    onStrategyChange: (strategyId: string) => void;
}

export function StrategyCards({ strategies, selectedStrategyId, onStrategyChange }: StrategyCardsProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {strategies.map((strategy) => {
                const isSelected = strategy.id === selectedStrategyId;
                const Icon = strategy.icon;

                return (
                    <button
                        key={strategy.id}
                        type="button"
                        onClick={() => onStrategyChange(strategy.id)}
                        className={cx(
                            "rounded-xl p-4 text-left ring-1 transition duration-100",
                            isSelected
                                ? "bg-brand-primary ring-brand-solid"
                                : "bg-primary ring-secondary hover:bg-primary_hover",
                        )}
                    >
                        <Icon
                            className={cx(
                                "mb-3 size-5 stroke-[2px]",
                                isSelected ? "text-brand-secondary" : "text-fg-quaternary",
                            )}
                        />
                        <p className="text-sm font-semibold text-primary">{strategy.name}</p>
                        <p className="mt-1 text-sm text-tertiary">{strategy.description}</p>
                    </button>
                );
            })}
        </div>
    );
}
