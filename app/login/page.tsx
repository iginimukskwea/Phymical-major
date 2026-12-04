import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/brand";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <div className="mb-10 flex flex-col items-start gap-4">
          <div className="flex size-14 items-center justify-center rounded-xl border border-line bg-surface shadow-sm">
            <Logo size={30} className="text-ink" />
          </div>
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-ink">
              Phymical-major
            </h1>
            <p className="mt-1 text-sm text-ink-faint">
              学習管理アカウントでサインインしてください。
            </p>
          </div>
        </div>

        <LoginForm />
      </div>

      <p className="mx-auto mt-10 max-w-sm text-[11px] leading-relaxed text-ink-faint">
        アカウントは管理者が発行します。パスワードを忘れた場合は
        Mr.F まで連絡してください。
      </p>
    </div>
  );
}
