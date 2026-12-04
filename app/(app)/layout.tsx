import { AppHeader } from "@/components/app-header";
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
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-[max(4rem,env(safe-area-inset-bottom))] pt-5">
        {children}
      </main>
    </div>
  );
}
