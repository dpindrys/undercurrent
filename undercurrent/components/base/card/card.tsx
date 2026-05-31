import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/utils/cx";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    /** Optional action element aligned to the right (e.g. a button or dropdown). */
    action?: ReactNode;
}

export interface CardContentProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

const CardRoot = ({ className, children, ...props }: CardProps) => (
    <div
        className={cx(
            "overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary",
            className,
        )}
        {...props}
    >
        {children}
    </div>
);

const CardHeader = ({ className, children, action, ...props }: CardHeaderProps) => (
    <div
        className={cx(
            "flex items-start justify-between gap-4 border-b border-secondary px-6 py-5",
            className,
        )}
        {...props}
    >
        <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
        {action}
    </div>
);

const CardTitle = ({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className={cx("text-lg font-semibold text-primary", className)} {...props}>
        {children}
    </h3>
);

const CardDescription = ({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
    <p className={cx("text-sm text-tertiary", className)} {...props}>
        {children}
    </p>
);

const CardContent = ({ className, children, ...props }: CardContentProps) => (
    <div className={cx("px-6 py-5", className)} {...props}>
        {children}
    </div>
);

const CardFooter = ({ className, children, ...props }: CardFooterProps) => (
    <div
        className={cx(
            "flex items-center gap-3 border-t border-secondary px-6 py-4",
            className,
        )}
        {...props}
    >
        {children}
    </div>
);

export const Card = Object.assign(CardRoot, {
    Header: CardHeader,
    Title: CardTitle,
    Description: CardDescription,
    Content: CardContent,
    Footer: CardFooter,
});
