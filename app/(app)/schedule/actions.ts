"use server";

import { revalidatePath } from "next/cache";
import { requireWriter } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function saveSchedule(formData: FormData): Promise<void> {
  const user = await requireWriter();
  const id = String(formData.get("id") ?? "");
  const date = String(formData.get("date") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const start = String(formData.get("start_time") ?? "") || null;
  const end = String(formData.get("end_time") ?? "") || null;

  if (!date || !title) throw new Error("日付と予定内容を入力してください。");
  if (start && end && end < start) throw new Error("終了時間は開始時間より後にしてください。");

  const payload = { date, title, start_time: start, end_time: end };

  if (id) {
    await db().from("schedules").update(payload).eq("id", id);
  } else {
    await db().from("schedules").insert({ ...payload, created_by: user.id });
  }

  revalidatePath("/schedule");
  revalidatePath("/home");
}

export async function deleteSchedule(id: string): Promise<void> {
  await requireWriter();
  await db().from("schedules").delete().eq("id", id);
  revalidatePath("/schedule");
  revalidatePath("/home");
}
