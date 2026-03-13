import { headers } from "next/headers";
import QRCode from "qrcode";

import { AppHeader } from "@/components/app-header";
import { buildLobbyRealtimePayload } from "@/lib/realtime/payloads";
import { hasDatabaseEnv } from "@/lib/env";
import { getPlayerSessionCookie } from "@/lib/session";

import { LobbyClient } from "@/app/room/[code]/lobby-client";
import type { LobbyState } from "@/app/room/[code]/lobby-client";

type RoomPageProps = {
  params: Promise<{
    code: string;
  }>;
};

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  const sessionToken = await getPlayerSessionCookie();
  const initialState: LobbyState = hasDatabaseEnv
    ? await buildLobbyRealtimePayload(code, sessionToken)
    : {
        roomFound: false,
        room: null,
        players: [],
        history: [],
        currentPlayer: null,
        canStart: false,
      };
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3000";
  const protocol = headerStore.get("x-forwarded-proto") ?? "http";
  const joinUrl = `${protocol}://${host}/join?code=${code}`;
  const qrCodeDataUrl = await QRCode.toDataURL(joinUrl, {
    margin: 1,
    width: 240,
  });

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="page-shell mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20 lg:grid-cols-[1fr_0.85fr] lg:px-8">
        <LobbyClient
          code={code}
          initialState={initialState}
          joinUrl={joinUrl}
          qrCodeDataUrl={qrCodeDataUrl}
        />
      </main>
    </div>
  );
}
