import { NextResponse } from "next/server";

import { serverEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { publishRoomUpdate } from "@/lib/realtime/hub.mjs";
import { leaveRoomBySession } from "@/lib/repositories/rooms";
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
    await leaveRoomBySession(sessionToken, code);
    publishRoomUpdate(code);

    const response = NextResponse.json({ ok: true, redirectTo: "/" });

    if (serverEnv.success) {
      response.cookies.set(serverEnv.data.SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    logger.error("Falha ao sair da sala", {
      code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nao foi possivel sair da sala.",
      },
      { status: 400 },
    );
  }
}
