import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./supabase";
import type { User } from "./types";

const COOKIE = "pm_session";
const SECRET = process.env.SESSION_SECRET ?? "phymical-major-dev-secret";
const MAX_AGE = 60 * 60 * 24 * 30;

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

function verify(payload: string, signature: string): boolean {
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function createSession(userId: string): Promise<void> {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + MAX_AGE * 1000 }),
  ).toString("base64url");
  const value = `${payload}.${sign(payload)}`;
  const store = await cookies();
  store.set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/**
 * 1 リクエスト内で同じユーザーの行を何度も取りに行かないよう、
 * userId 単位でメモ化する。layout と page が両方 requireUser() を
 * 呼んでも Supabase へのクエリは 1 回で済む (~150ms の節約)。
 */
const loadUser = cache(async (userId: string): Promise<User | null> => {
  const { data, error } = await db()
    .from("users")
    .select("id, username, password, role, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as User;
});

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  if (!raw) return null;

  const [payload, signature] = raw.split(".");
  if (!payload || !signature || !verify(payload, signature)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      userId: string;
      exp: number;
    };
    if (!parsed.userId || parsed.exp < Date.now()) return null;
    return await loadUser(parsed.userId);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireWriter(): Promise<User> {
  const user = await requireUser();
  if (user.role === "guest") redirect("/home");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/home");
  return user;
}

/** 表示用の役職ラベル。部長/副部長はランキングから動的に決まる。 */
export type DisplayTitle = "最高権限者" | "部長" | "副部長" | "一般" | "閲覧専用";
