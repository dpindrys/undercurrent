"use client";

import { HelpCircle } from "@untitledui/icons";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";

interface MetricHelpLabelProps {
    /** Visible label text. Omit or pass empty string for an icon-only help control. */
    label?: string;
    help: string;
    /** Tooltip title when label is empty. */
    helpTitle?: string;
    className?: string;
}

/** Label + help-circle tooltip using the shared Untitled UI tooltip pattern. */
export function MetricHelpLabel({ label, help, helpTitle, className }: MetricHelpLabelProps) {
    const title = (label && label.trim()) || helpTitle || "About this metric";

    return (
        <span className={cx("inline-flex items-center gap-1 text-secondary", className)}>
            {label ? <span>{label}</span> : null}
            <Tooltip title={title} description={help} placement="top">
                <TooltipTrigger
                    aria-label={`About ${title}`}
                    className="inline-flex cursor-pointer text-fg-quaternary transition duration-100 ease-linear hover:text-fg-quaternary_hover focus:text-fg-quaternary_hover"
                >
                    <HelpCircle className="size-3.5 stroke-[2.25px]" aria-hidden="true" />
                </TooltipTrigger>
            </Tooltip>
        </span>
    );
}
