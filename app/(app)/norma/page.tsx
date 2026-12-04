import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getNormaBooks, getNormaRecords } from "@/lib/queries";
import { getRanking, getRankingEntry, titleFor } from "@/lib/ranking";
import { normaQuota, formatJst } from "@/lib/norma";
import { NormaTabs } from "./norma-tabs";

export const metadata: Metadata = { title: "ノルマ管理" };

export default async function NormaPage() {
  // user に依存しないクエリは認証と並列に走らせる
  const [user, books, ranking] = await Promise.all([
    requireUser(),
    getNormaBooks(),
    getRanking(),
  ]);
  const isGuest = user.role === "guest";
  const records = await getNormaRecords(user.id);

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
      ranking={isGuest ? [] : ranking}
      nowLabel={formatJst(new Date())}
    />
  );
}
