import { AppHeader } from "@/components/app-header";
import { PushPromptBanner } from "@/components/push-notification-card";
import { requireUser } from "@/lib/auth";
import { canPostNotice, getRankingEntry, titleFor } from "@/lib/ranking";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const entry = await getRankingEntry(user.id);
  const title = titleFor(user, entry);

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <AppHeader
        username={user.username}
        title={title}
        canPostNotice={canPostNotice(user, entry)}
      />
      <div className="relative flex-1 bg-gradient-to-b from-[#1e3a8a] via-[#1e40af] to-[#1d4ed8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.14),transparent_65%)]"
        />
        <main className="relative mx-auto w-full max-w-2xl px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-4">
          <PushPromptBanner />
          {children}
        </main>
      </div>
    </div>
  );
}