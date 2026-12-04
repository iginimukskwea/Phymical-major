"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  Clapperboard,
  FileText,
  House,
  Library,
  LogOut,
  Menu,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { Logo, Wordmark } from "./brand";
import { Badge } from "./ui/primitives";
import { cn } from "@/lib/utils";
import type { DisplayTitle } from "@/lib/auth";

const NAV = [
  { href: "/account", label: "アカウント詳細", icon: UserRound },
  { href: "/notices", label: "お知らせ一覧", icon: Bell },
  { href: "/learning", label: "学習コンテンツ", icon: Clapperboard },
  { href: "/east", label: "EAST", icon: FileText },
  { href: "/grades", label: "成績帳簿", icon: ChartNoAxesColumn },
  { href: "/library", label: "ライブラリー", icon: Library },
] as const;

const SECONDARY = [
  { href: "/norma", label: "ノルマ管理", icon: Target },
  { href: "/schedule", label: "予定", icon: CalendarDays },
] as const;

export function AppHeader({
  username,
  title,
  canPostNotice,
}: {
  username: string;
  title: DisplayTitle;
  canPostNotice: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="メニューを開く"
            aria-expanded={open}
            className="-ml-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink active:scale-[0.98]"
          >
            <Menu className="size-5" strokeWidth={1.75} />
          </button>

          <Link
            href="/home"
            aria-label="ホームへ"
            className="flex items-center gap-2 rounded-md px-1 py-1 transition-opacity hover:opacity-80"
          >
            <Logo size={20} className="text-ink" />
            <Wordmark className="text-[13px] tracking-tight" />
          </Link>

          <Link
            href="/account"
            className="flex max-w-[42%] items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1.5 text-xs transition-colors hover:border-zinc-600 active:scale-[0.98]"
          >
            <span className="truncate font-medium text-ink">{username}</span>
            <span
              className={cn(
                "hidden shrink-0 text-[10px] font-medium sm:inline",
                title === "最高権限者" && "text-red-400",
                title === "部長" && "text-amber-400",
                title === "副部長" && "text-zinc-400",
                (title === "一般" || title === "閲覧専用") && "text-ink-faint",
              )}
            >
              {title}
            </span>
          </Link>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="メニューを閉じる"
            onClick={() => setOpen(false)}
            className="drawer-overlay absolute inset-0 cursor-pointer bg-black/65 backdrop-blur-[2px]"
            data-state="open"
          />
          <div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="メインメニュー"
            data-state="open"
            className="drawer-panel absolute inset-y-0 left-0 flex w-[82%] max-w-[19rem] flex-col border-r border-line bg-canvas-soft outline-none"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <Link
                href="/home"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md py-1 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
              >
                <Logo size={18} />
                Phymical-major
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md border border-line-strong text-ink-muted transition-colors hover:border-zinc-600 hover:text-ink active:scale-[0.98]"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-2 py-3">
              <ul className="space-y-0.5">
                <DrawerItem
                  href="/home"
                  label="ホーム"
                  icon={House}
                  active={pathname === "/home"}
                  onSelect={() => setOpen(false)}
                />
              </ul>

              <div className="mt-5 px-3 text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                メニュー
              </div>
              <ul className="mt-1.5 space-y-0.5">
                {NAV.map((item) => (
                  <DrawerItem
                    key={item.href}
                    {...item}
                    active={pathname.startsWith(item.href)}
                    onSelect={() => setOpen(false)}
                    badge={
                      item.href === "/notices" && canPostNotice ? "投稿可" : undefined
                    }
                  />
                ))}
              </ul>

              <div className="mt-5 px-3 text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                学習
              </div>
              <ul className="mt-1.5 space-y-0.5">
                {SECONDARY.map((item) => (
                  <DrawerItem
                    key={`${item.href}-${item.label}`}
                    {...item}
                    active={pathname.startsWith(item.href)}
                    onSelect={() => setOpen(false)}
                  />
                ))}
              </ul>
            </nav>

            <div className="border-t border-line p-3">
              <form action="/api/logout" method="post">
                <button
                  type="submit"
                  className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink-muted transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-red-400 active:scale-[0.98]"
                >
                  <LogOut className="size-4" strokeWidth={1.75} />
                  ログアウト
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function DrawerItem({
  href,
  label,
  icon: Icon,
  active,
  badge,
  onSelect,
}: {
  href: string;
  label: string;
  icon: typeof Bell;
  active: boolean;
  badge?: string;
  onSelect: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors active:scale-[0.99]",
          active
            ? "bg-surface-2 text-ink"
            : "text-ink-muted hover:bg-surface hover:text-ink",
        )}
      >
        <Icon
          className={cn("size-4 shrink-0", active ? "text-ink" : "text-ink-faint")}
          strokeWidth={1.75}
        />
        <span className="flex-1 truncate">{label}</span>
        {badge ? <Badge tone="accent">{badge}</Badge> : null}
        {active ? (
          <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
        ) : null}
      </Link>
    </li>
  );
}
