import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors cursor-pointer active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover border border-transparent shadow-[0_1px_0_rgba(255,255,255,0.08)_inset]",
  secondary:
    "border border-line-strong bg-surface-2 text-ink hover:border-zinc-500 hover:bg-[#1d1d21]",
  ghost:
    "border border-transparent text-ink-muted hover:bg-surface-2 hover:text-ink",
  danger:
    "border border-accent/40 bg-accent/10 text-red-400 hover:bg-accent/20 hover:border-accent/60",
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
