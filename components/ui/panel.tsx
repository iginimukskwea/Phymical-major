import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** 濃いブルー背景の上に置く、真っ白な角丸カード。 */
export function Panel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** カード上部: アイコン + タイトル + 件数バッジ + 「→ 一覧を見る」。 */
export function PanelHeader({
  icon: Icon,
  title,
  count,
  linkLabel = "一覧を見る",
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  count?: number | string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 border-b border-gray-200 px-4 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
        <Icon className="size-4" strokeWidth={2} />
      </span>
      <h2 className="min-w-0 truncate text-[15px] font-bold tracking-tight text-gray-900">
        {title}
      </h2>
      {count !== undefined ? <CountPill>{count}</CountPill> : null}
      <span className="ml-auto flex shrink-0 items-center gap-0.5 text-xs font-bold text-blue-600">
        <ChevronRight className="size-4" strokeWidth={2.5} />
        {linkLabel}
      </span>
    </div>
  );
}

/** 件数を示す青い丸バッジ。 */
export function CountPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-bold leading-none text-white">
      {children}
    </span>
  );
}

type PillTone = "red" | "green" | "blue" | "amber" | "violet" | "gray";

/** お知らせカテゴリなどの塗りつぶしピルバッジ。 */
export function Pill({
  tone = "blue",
  className,
  children,
}: {
  tone?: PillTone;
  className?: string;
  children: React.ReactNode;
}) {
  const tones: Record<PillTone, string> = {
    red: "bg-red-500 text-white",
    green: "bg-green-600 text-white",
    blue: "bg-blue-500 text-white",
    amber: "bg-amber-500 text-white",
    violet: "bg-violet-500 text-white",
    gray: "bg-gray-500 text-white",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 py-[3px] text-[10px] font-bold leading-none tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** ブルー背景の上に置くページ見出し (白文字)。 */
export function PageTitle({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {Icon ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/25">
            <Icon className="size-5 text-white" strokeWidth={1.9} />
          </span>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-white">{title}</h1>
          {subtitle ? (
            <p className="mt-0.5 text-xs leading-snug text-blue-100">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
