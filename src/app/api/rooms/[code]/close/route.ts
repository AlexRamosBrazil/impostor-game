import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { closeRoomByHostSession } from "@/lib/repositories/rooms";
import { clearPlayerSessionCookie, getPlayerSessionCookie } from "@/lib/session";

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
    await closeRoomByHostSession(sessionToken, code);
    publishRoomUpdate(code);
    await clearPlayerSessionCookie();

    return NextResponse.json({ ok: true, redirectTo: "/" });
  } catch (error) {
    logger.error("Falha ao encerrar sala", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nao foi possivel encerrar a partida.",
      },
      { status: 400 },
    );
  }
}
