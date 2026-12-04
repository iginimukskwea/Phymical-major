import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getAllUsers, getGradesFor } from "@/lib/queries";
import { GradeBoard } from "./grade-board";

export const metadata: Metadata = { title: "成績帳簿" };

export default async function GradesPage() {
  const [user, grades, users] = await Promise.all([
    requireUser(),
    // 管理者は全員分、一般は自分の分のみ。user を待たずに両方投げる。
    getGradesFor("", true),
    getAllUsers(),
  ]);
  const isAdmin = user.role === "admin";

  return (
    <GradeBoard
      grades={isAdmin ? grades : grades.filter((g) => g.user_id === user.id)}
      users={users.filter((item) => item.role !== "admin")}
      isAdmin={isAdmin}
      viewerName={user.username}
    />
  );
}
