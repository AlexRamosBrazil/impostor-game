import { randomBytes } from "crypto";

import { cookies } from "next/headers";

import { serverEnv } from "@/lib/env";

export function generateSessionToken() {
  return randomBytes(24).toString("hex");
}

export async function setPlayerSessionCookie(sessionToken: string) {
  if (!serverEnv.success) {
    throw new Error("SESSION_COOKIE_NAME nao configurado.");
  }

  const cookieStore = await cookies();
  cookieStore.set(serverEnv.data.SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getPlayerSessionCookie() {
  if (!serverEnv.success) {
    return undefined;
  }

  const cookieStore = await cookies();
  return cookieStore.get(serverEnv.data.SESSION_COOKIE_NAME)?.value;
}

export async function clearPlayerSessionCookie() {
  if (!serverEnv.success) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.delete(serverEnv.data.SESSION_COOKIE_NAME);
}
