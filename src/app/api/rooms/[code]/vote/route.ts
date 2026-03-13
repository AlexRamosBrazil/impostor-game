import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { submitVoteBySession } from "@/lib/repositories/rooms";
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

  const body = (await request.json()) as {
    targetPlayerId?: string | null;
    isBlank?: boolean;
    wordGuess?: string | null;
  };

  try {
    await submitVoteBySession(sessionToken, code, {
      targetPlayerId: body.targetPlayerId ?? null,
      isBlank: Boolean(body.isBlank),
      wordGuess: body.wordGuess ?? null,
    });
    publishRoomUpdate(code);

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("Falha ao registrar voto", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nao foi possivel registrar o voto.",
      },
      { status: 400 },
    );
  }
}
