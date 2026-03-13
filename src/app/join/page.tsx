import { AppHeader } from "@/components/app-header";
import { JoinRoomForm } from "@/app/join/join-room-form";
import { hasDatabaseEnv } from "@/lib/env";

type JoinRoomPageProps = {
  searchParams: Promise<{
    code?: string;
  }>;
};

export default async function JoinRoomPage({ searchParams }: JoinRoomPageProps) {
  const { code } = await searchParams;

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="page-shell mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pb-20 lg:px-8">
        <JoinRoomForm enabled={hasDatabaseEnv} initialCode={(code ?? "").toUpperCase()} />
      </main>
    </div>
  );
}
