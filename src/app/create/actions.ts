"use server";

import { redirect } from "next/navigation";

import { createRoomWithHost } from "@/lib/repositories/rooms";
import { hasDatabaseEnv } from "@/lib/env";
import { setPlayerSessionCookie } from "@/lib/session";

export type CreateRoomActionState = {
  error?: string;
};

export async function createRoomAction(
  _: CreateRoomActionState,
  formData: FormData,
): Promise<CreateRoomActionState> {
  if (!hasDatabaseEnv) {
    return {
      error: "Configure DATABASE_URL em .env.local antes de criar salas reais.",
    };
  }

  const nickname = String(formData.get("nickname") ?? "").trim();
  const discussionDurationSeconds = Number(
    formData.get("discussionDurationSeconds") ?? 180,
  );
  const revealDurationSeconds = Number(formData.get("revealDurationSeconds") ?? 8);
  const votingDurationSeconds = Number(formData.get("votingDurationSeconds") ?? 45);
  const maxRounds = Number(formData.get("maxRounds") ?? 5);
  const impostorCount = Number(formData.get("impostorCount") ?? 1);
  const enabledCategoryIds = formData
    .getAll("enabledCategoryIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (nickname.length < 2) {
    return { error: "Informe um apelido com pelo menos 2 caracteres." };
  }

  if (!enabledCategoryIds.length) {
    return { error: "Selecione pelo menos uma categoria para o sorteio." };
  }

  let roomCode = "";
  let sessionToken = "";

  try {
    const result = await createRoomWithHost({
      nickname,
      discussionDurationSeconds,
      revealDurationSeconds,
      votingDurationSeconds,
      maxRounds,
      impostorCount,
      enabledCategoryIds,
    });

    roomCode = result.roomCode;
    sessionToken = result.sessionToken;
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Nao foi possivel criar a sala.",
    };
  }

  await setPlayerSessionCookie(sessionToken);
  redirect(`/room/${roomCode}`);
}
