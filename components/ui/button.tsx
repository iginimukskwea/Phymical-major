import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-bold transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const variants: Record<Variant, string> = {
  /* 塗りつぶし: ポータルの主アクション (ブランドブルー) */
  primary:
    "border border-blue-600 bg-blue-600 text-white shadow-sm hover:border-blue-700 hover:bg-blue-700",
  /* 枠線 + 白塗り: 背景と同化しない */
  secondary:
    "border border-gray-300 bg-white text-gray-700 shadow-sm hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700",
  ghost:
    "border border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900",
  danger:
    "border border-red-300 bg-white text-red-600 shadow-sm hover:border-red-500 hover:bg-red-50",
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
