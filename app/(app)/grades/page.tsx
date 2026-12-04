import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getAllUsers, getGradesFor } from "@/lib/queries";
import { GradeBoard } from "./grade-board";

export const metadata: Metadata = { title: "成績帳簿" };

export default async function GradesPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [grades, users] = await Promise.all([
    getGradesFor(user.id, isAdmin),
    isAdmin ? getAllUsers() : Promise.resolve([]),
  ]);

  return (
    <GradeBoard
      grades={grades}
      users={users.filter((item) => item.role !== "admin")}
      isAdmin={isAdmin}
      viewerName={user.username}
    />
  );
}
