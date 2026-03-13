"use server";

import { redirect } from "next/navigation";

import { hasDatabaseEnv } from "@/lib/env";
import { joinRoomAsPlayer } from "@/lib/repositories/rooms";
import { setPlayerSessionCookie } from "@/lib/session";

export type JoinRoomActionState = {
  error?: string;
};

export async function joinRoomAction(
  _: JoinRoomActionState,
  formData: FormData,
): Promise<JoinRoomActionState> {
  if (!hasDatabaseEnv) {
    return {
      error: "Configure DATABASE_URL em .env.local antes de entrar em salas reais.",
    };
  }

  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const nickname = String(formData.get("nickname") ?? "").trim();

  if (code.length !== 6) {
    return { error: "Informe um codigo de sala valido com 6 caracteres." };
  }

  if (nickname.length < 2) {
    return { error: "Informe um apelido com pelo menos 2 caracteres." };
  }

  let roomCode = "";
  let sessionToken = "";

  try {
    const result = await joinRoomAsPlayer({ code, nickname });
    roomCode = result.roomCode;
    sessionToken = result.sessionToken;
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Nao foi possivel entrar na sala.",
    };
  }

  await setPlayerSessionCookie(sessionToken);
  redirect(`/room/${roomCode}`);
}
