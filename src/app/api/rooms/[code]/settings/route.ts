import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { updateRoomSettingsByHostSession } from "@/lib/repositories/rooms";
import { getPlayerSessionCookie } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    code: string;
  }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const { code } = await params;
  const sessionToken = await getPlayerSessionCookie();

  if (!sessionToken) {
    return NextResponse.json({ error: "Sessao ausente." }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as
    | {
        revealDurationSeconds?: number;
        discussionDurationSeconds?: number;
        votingDurationSeconds?: number;
        maxRounds?: number;
        impostorCount?: number;
        enabledCategoryIds?: string[];
      }
    | null;

  if (!payload) {
    return NextResponse.json({ error: "Configuracoes invalidas." }, { status: 400 });
  }

  try {
    await updateRoomSettingsByHostSession(sessionToken, code, {
      revealDurationSeconds: Number(payload.revealDurationSeconds ?? 8),
      discussionDurationSeconds: Number(payload.discussionDurationSeconds ?? 180),
      votingDurationSeconds: Number(payload.votingDurationSeconds ?? 45),
      maxRounds: Number(payload.maxRounds ?? 5),
      impostorCount: Number(payload.impostorCount ?? 1),
      enabledCategoryIds: Array.isArray(payload.enabledCategoryIds)
        ? payload.enabledCategoryIds.map((value) => String(value))
        : [],
    });
    publishRoomUpdate(code);

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("Falha ao atualizar configuracoes", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nao foi possivel atualizar as configuracoes.",
      },
      { status: 400 },
    );
  }
}
