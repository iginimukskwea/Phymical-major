import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/brand";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-[#1e3a8a] via-[#1e40af] to-[#1d4ed8] px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-lg">
            <Logo size={34} className="text-blue-700" />
          </div>
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-white">
              Phymical<span className="text-blue-200">-major</span>
            </h1>
            <p className="mt-1 text-sm font-medium text-blue-100">
              学習管理ポータルにサインイン
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-200 pb-3">
            <span className="h-5 w-1 rounded-full bg-blue-600" />
            <p className="text-sm font-bold text-gray-900">ログイン</p>
          </div>
          <LoginForm />
        </div>

        <p className="mx-auto mt-6 max-w-sm text-center text-[11px] leading-relaxed font-medium text-blue-100">
          アカウントは管理者が発行します。パスワードを忘れた場合は
          Mr.F まで連絡してください。
        </p>
      </div>
    </div>
  );
}
