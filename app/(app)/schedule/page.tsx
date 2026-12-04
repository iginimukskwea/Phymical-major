import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getSchedules } from "@/lib/queries";
import { ScheduleBoard } from "./schedule-board";

export const metadata: Metadata = { title: "予定" };

export default async function SchedulePage() {
  const [user, schedules] = await Promise.all([requireUser(), getSchedules()]);

  return <ScheduleBoard schedules={schedules} readOnly={user.role === "guest"} />;
}
