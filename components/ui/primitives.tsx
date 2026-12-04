import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "accent" | "amber" | "muted";
}) {
  const tones = {
    neutral: "border-gray-300 bg-gray-100 text-gray-600",
    accent: "border-red-300 bg-red-50 text-red-600",
    amber: "border-amber-300 bg-amber-50 text-amber-700",
    muted: "border-transparent bg-transparent text-gray-400",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold leading-tight",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Meter({
  value,
  max = 100,
  className,
  tone = "accent",
}: {
  value: number;
  max?: number;
  className?: string;
  tone?: "accent" | "neutral";
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-gray-200", className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          tone === "accent" ? "bg-blue-600" : "bg-gray-500",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-[15px] font-bold tracking-tight text-gray-900">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-xs font-medium text-gray-500">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center shadow-sm">
      <p className="text-sm font-bold text-gray-700">{title}</p>
      {description ? (
        <p className="max-w-xs text-xs leading-relaxed text-gray-500">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
