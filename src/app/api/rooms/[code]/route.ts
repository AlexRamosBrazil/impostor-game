import { NextResponse } from "next/server";

import { hasDatabaseEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { buildLobbyRealtimePayload } from "@/lib/realtime/payloads";
import { getPlayerSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    code: string;
  }>;
};

export async function GET(_: Request, { params }: RouteContext) {
  const { code } = await params;

  if (!hasDatabaseEnv) {
    return NextResponse.json({ roomFound: false }, { status: 503 });
  }

  const sessionToken = await getPlayerSessionCookie();
  try {
    const payload = await buildLobbyRealtimePayload(code, sessionToken);
    return NextResponse.json(payload, { status: payload.roomFound ? 200 : 404 });
  } catch (error) {
    logger.error("Falha ao obter payload do lobby", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ roomFound: false }, { status: 500 });
  }
}
