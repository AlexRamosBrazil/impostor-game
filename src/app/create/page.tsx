import { AppHeader } from "@/components/app-header";
import { CreateRoomForm } from "@/app/create/create-room-form";
import { hasDatabaseEnv } from "@/lib/env";

export default function CreateRoomPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="page-shell mx-auto grid w-full max-w-5xl gap-8 px-6 pb-20 lg:grid-cols-[1fr_0.85fr] lg:px-8">
        <CreateRoomForm enabled={hasDatabaseEnv} />
      </main>
    </div>
  );
}
