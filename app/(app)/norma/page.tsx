import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getNormaBooks, getNormaRecords } from "@/lib/queries";
import { getRanking, getRankingEntry, titleFor } from "@/lib/ranking";
import { normaQuota, formatJst } from "@/lib/norma";
import { NormaTabs } from "./norma-tabs";

export const metadata: Metadata = { title: "ノルマ管理" };

export default async function NormaPage() {
  const user = await requireUser();
  const isGuest = user.role === "guest";

  const [books, records, ranking] = await Promise.all([
    getNormaBooks(),
    getNormaRecords(user.id),
    isGuest ? Promise.resolve([]) : getRanking(),
  ]);

  const entry = ranking.find((item) => item.userId === user.id) ?? null;
  const quota = normaQuota();

  return (
    <NormaTabs
      books={books}
      records={records}
      quota={quota}
      isGuest={isGuest}
      myTotal={records.length}
      username={user.username}
      myTitle={titleFor(user, entry)}
      ranking={ranking}
      nowLabel={formatJst(new Date())}
    />
  );
}
