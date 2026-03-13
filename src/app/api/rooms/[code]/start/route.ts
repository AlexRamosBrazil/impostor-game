import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { startRoundByHostSession } from "@/lib/repositories/rooms";
import { getPlayerSessionCookie } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    code: string;
  }>;
};

export async function POST(_: Request, { params }: RouteContext) {
  const { code } = await params;
  const sessionToken = await getPlayerSessionCookie();

  if (!sessionToken) {
    return NextResponse.json({ error: "Sessao ausente." }, { status: 401 });
  }

  try {
    await startRoundByHostSession(sessionToken, code);
    publishRoomUpdate(code);
    return NextResponse.json({ ok: true, redirectTo: `/play/${code}` });
  } catch (error) {
    logger.error("Falha ao iniciar rodada", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nao foi possivel iniciar a rodada.",
      },
      { status: 400 },
    );
  }
}
