import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors cursor-pointer active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  /* 塗りつぶし: 白背景でもはっきり目立つ主アクション */
  primary:
    "border border-accent bg-accent text-white shadow-sm hover:border-accent-hover hover:bg-accent-hover",
  /* 枠線 + 薄グレー塗り: 背景と同化しない */
  secondary:
    "border border-line-strong bg-white text-ink shadow-sm hover:border-gray-400 hover:bg-surface-2",
  ghost:
    "border border-transparent text-ink-muted hover:bg-surface-2 hover:text-ink",
  danger:
    "border border-accent/40 bg-accent/5 text-accent hover:border-accent/60 hover:bg-accent/10",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-5 text-[15px]",
  icon: "h-10 w-10",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant = "secondary", size = "md", type, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  },
);

/** Link をボタンと同じ見た目にするためのクラス生成。 */
export function buttonClass(variant: Variant = "secondary", size: Size = "md") {
  return cn(base, variants[variant], sizes[size]);
}
