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
    panelRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      {/* z-30: ヘッダー。ドロワー(z-50)より下なので重ならない */}
      <header className="safe-t sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="メニューを開く"
            aria-expanded={open}
            className="relative z-10 -ml-1 inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-md border border-transparent text-ink-muted transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink active:scale-[0.98]"
          >
            <Menu className="pointer-events-none size-5" strokeWidth={1.75} />
          </button>

          <Link
            href="/home"
            aria-label="ホームへ"
            className="flex items-center gap-2 rounded-md px-1 py-1 transition-opacity hover:opacity-70"
          >
            <Logo size={20} className="text-ink" />
            <Wordmark className="text-[13px] tracking-tight" />
          </Link>

          <Link
            href="/account"
            className="flex max-w-[42%] items-center gap-1.5 rounded-md border border-line-strong bg-white px-2 py-1.5 text-xs shadow-sm transition-colors hover:border-gray-400 hover:bg-surface-2 active:scale-[0.98]"
          >
            <span className="truncate font-medium text-ink">{username}</span>
            <span
              className={cn(
                "hidden shrink-0 text-[10px] font-medium sm:inline",
                title === "最高権限者" && "text-accent",
                title === "部長" && "text-amber-700",
                title === "副部長" && "text-gray-600",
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
          {/* 背景オーバーレイ。タップで閉じる */}
          <button
            type="button"
            aria-label="メニューを閉じる"
            onClick={() => setOpen(false)}
            className="drawer-overlay absolute inset-0 cursor-pointer bg-gray-900/40 backdrop-blur-[1px]"
            data-state="open"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="メインメニュー"
            data-state="open"
            className="drawer-panel absolute inset-y-0 left-0 flex w-[84%] max-w-[19rem] flex-col border-r border-line bg-white shadow-xl outline-none"
          >
            <div className="safe-t flex items-center justify-between border-b border-line px-4 pb-3">
              <Link
                href="/home"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md py-1 text-sm font-semibold tracking-tight transition-opacity hover:opacity-70"
              >
                <Logo size={18} />
                Phymical-major
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
                className="inline-flex size-10 cursor-pointer touch-manipulation items-center justify-center rounded-md border border-line-strong bg-white text-ink-muted shadow-sm transition-colors hover:border-gray-400 hover:bg-surface-2 hover:text-ink active:scale-[0.98]"
              >
                <X className="pointer-events-none size-4" strokeWidth={2} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-3">
              <ul className="space-y-0.5">
                <DrawerItem
                  href="/home"
                  label="ホーム"
                  icon={House}
                  active={pathname === "/home"}
                  onSelect={() => setOpen(false)}
                />
              </ul>

              <div className="mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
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

              <div className="mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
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

            <div className="safe-b border-t border-line px-3 pt-3">
              <form action="/api/logout" method="post">
                <button
                  type="submit"
                  className="flex h-11 w-full cursor-pointer touch-manipulation items-center gap-3 rounded-md border border-line-strong bg-white px-3 text-sm font-medium text-ink-muted shadow-sm transition-colors hover:border-accent/50 hover:bg-accent/5 hover:text-accent active:scale-[0.98]"
                >
                  <LogOut className="pointer-events-none size-4" strokeWidth={1.75} />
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
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-11 cursor-pointer touch-manipulation items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors active:scale-[0.99]",
          active
            ? "bg-surface-2 text-ink"
            : "text-ink-muted hover:bg-surface-2 hover:text-ink",
        )}
      >
        <Icon
          className={cn(
            "pointer-events-none size-4 shrink-0",
            active ? "text-ink" : "text-ink-faint",
          )}
          strokeWidth={1.75}
        />
        <span className="pointer-events-none flex-1 truncate">{label}</span>
        {badge ? <Badge tone="accent" className="pointer-events-none">{badge}</Badge> : null}
        {active ? (
          <span
            className="pointer-events-none size-1.5 shrink-0 rounded-full bg-accent"
            aria-hidden
          />
        ) : null}
      </Link>
    </li>
  );
}
