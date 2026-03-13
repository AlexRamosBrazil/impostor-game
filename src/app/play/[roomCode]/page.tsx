import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { getGameSnapshot } from "@/lib/repositories/rooms";
import { hasDatabaseEnv } from "@/lib/env";
import { getPlayerSessionCookie } from "@/lib/session";
import { PlayClient } from "@/app/play/[roomCode]/play-client";

type PlayPageProps = {
  params: Promise<{
    roomCode: string;
  }>;
};

export default async function PlayPage({ params }: PlayPageProps) {
  const { roomCode } = await params;

  if (!hasDatabaseEnv) {
    redirect("/");
  }

  const sessionToken = await getPlayerSessionCookie();
  const snapshot = await getGameSnapshot(sessionToken, roomCode);

  if (!snapshot) {
    redirect(`/room/${roomCode}`);
  }

  return (
    <div className="min-h-screen">
      <AppHeader />
      <PlayClient initialSnapshot={snapshot} />
    </div>
  );
}
