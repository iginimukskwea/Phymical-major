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
import { Logo } from "./brand";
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
      <header className="safe-t sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="メニューを開く"
            aria-expanded={open}
            className="relative z-10 inline-flex size-10 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 shadow-sm transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
          >
            <Menu className="pointer-events-none size-5" strokeWidth={2.2} />
          </button>

          <Link
            href="/home"
            prefetch={true}
            aria-label="ホームへ"
            className="flex items-center gap-1.5 rounded-md px-1 py-1 transition-opacity hover:opacity-70"
          >
            <Logo size={19} className="text-brand" />
            <span className="text-[14px] font-bold tracking-tight text-gray-900">
              Phymical<span className="text-blue-600">-major</span>
            </span>
          </Link>

          <Link
            href="/account"
            prefetch={true}
            className="flex max-w-[44%] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2 py-1.5 shadow-sm transition-colors hover:border-blue-600 hover:bg-blue-50"
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
              <UserRound className="pointer-events-none size-3" strokeWidth={2.4} />
            </span>
            <span className="truncate text-xs font-bold text-gray-900">{username}</span>
            <span
              className={cn(
                "hidden shrink-0 rounded px-1 py-px text-[10px] font-bold sm:inline",
                title === "最高権限者" && "bg-red-50 text-red-600",
                title === "部長" && "bg-amber-50 text-amber-700",
                title === "副部長" && "bg-gray-100 text-gray-600",
                (title === "一般" || title === "閲覧専用") && "bg-gray-100 text-gray-500",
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
            className="drawer-overlay absolute inset-0 cursor-pointer bg-gray-900/50 backdrop-blur-[1px]"
            data-state="open"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="メインメニュー"
            data-state="open"
            className="drawer-panel absolute inset-y-0 left-0 flex w-[84%] max-w-[19rem] flex-col bg-white shadow-2xl outline-none"
          >
            <div className="safe-t flex items-center justify-between border-b border-gray-200 bg-brand px-4 pb-3">
              <Link
                href="/home"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md py-1 text-sm font-bold tracking-tight text-white transition-opacity hover:opacity-80"
              >
                <Logo size={18} className="text-white" />
                Phymical-major
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
                className="inline-flex size-10 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X className="pointer-events-none size-4" strokeWidth={2.5} />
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

              <div className="mt-5 px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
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

              <div className="mt-5 px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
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

            <div className="safe-b border-t border-gray-200 px-3 pt-3">
              <form action="/api/logout" method="post">
                <button
                  type="submit"
                  className="flex h-11 w-full cursor-pointer touch-manipulation items-center gap-3 rounded-lg border border-gray-300 bg-white px-3 text-sm font-bold text-gray-600 shadow-sm transition-colors hover:border-red-400 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="pointer-events-none size-4" strokeWidth={2} />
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
        prefetch={true}
        onClick={onSelect}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-11 cursor-pointer touch-manipulation items-center gap-3 rounded-lg px-3 text-sm font-bold transition-colors",
          active
            ? "bg-blue-50 text-blue-700"
            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
        )}
      >
        {active ? (
          <span
            className="pointer-events-none absolute inset-y-1.5 left-0 w-1 rounded-full bg-blue-600"
            aria-hidden
          />
        ) : null}
        <Icon
          className={cn(
            "pointer-events-none size-4 shrink-0",
            active ? "text-blue-600" : "text-gray-400",
          )}
          strokeWidth={2}
        />
        <span className="pointer-events-none flex-1 truncate">{label}</span>
        {badge ? (
          <Badge tone="accent" className="pointer-events-none font-bold">
            {badge}
          </Badge>
        ) : null}
      </Link>
    </li>
  );
}
