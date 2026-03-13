import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { resetMatchByHostSession } from "@/lib/repositories/rooms";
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
    | { mode?: "lobby" | "start" }
    | null;
  const mode = payload?.mode === "start" ? "start" : "lobby";

  try {
    await resetMatchByHostSession(sessionToken, code, mode);
    publishRoomUpdate(code);

    return NextResponse.json({
      ok: true,
      redirectTo: mode === "start" ? `/play/${code}` : `/room/${code}`,
    });
  } catch (error) {
    logger.error("Falha ao reiniciar partida", {
      code,
      mode,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nao foi possivel reiniciar a partida.",
      },
      { status: 400 },
    );
  }
}
