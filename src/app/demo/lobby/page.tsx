import Link from "next/link";
import { ArrowLeft, Copy, QrCode, RadioTower, Users } from "lucide-react";

import { AppHeader } from "@/components/app-header";

const demoPlayers = [
  { id: "1", nickname: "Paula", isHost: true, isConnected: true, isEliminated: false },
  { id: "2", nickname: "Diego", isHost: false, isConnected: true, isEliminated: false },
  { id: "3", nickname: "Carla", isHost: false, isConnected: true, isEliminated: false },
  { id: "4", nickname: "Rafa", isHost: false, isConnected: true, isEliminated: false },
];

export default function DemoLobbyPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="page-shell mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20 lg:grid-cols-[1fr_0.85fr] lg:px-8">
        <section className="panel rounded-[32px] p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="eyebrow">
              <RadioTower className="size-4" />
              Lobby de exemplo
            </span>
            <span className="rounded-full border border-line px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-muted">
              Sala ABC123
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
            <div>
              <h2 className="text-4xl font-black tracking-tight">Assim fica a sala antes do jogo</h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
                Este exemplo mostra como os participantes aparecem no lobby enquanto aguardam o inicio da partida.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded-full border border-line px-4 py-3 text-sm font-bold"
              >
                <span className="inline-flex items-center gap-2">
                  <Copy className="size-4" />
                  Copiar codigo
                </span>
              </button>

              <button
                type="button"
                className="rounded-full border border-line px-4 py-3 text-sm font-bold"
              >
                <span className="inline-flex items-center gap-2">
                  <QrCode className="size-4" />
                  Mostrar QR code
                </span>
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4">
            {demoPlayers.map((player) => (
              <article
                key={player.id}
                className="flex items-center justify-between rounded-3xl border border-line px-5 py-4"
              >
                <div>
                  <p className="text-lg font-bold">{player.nickname}</p>
                  <p className="text-sm text-muted">
                    {player.isHost ? "Host da sala" : "Participante"}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-300">
                  Online
                </span>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="panel-strong rounded-[32px] p-8">
            <div className="flex items-center gap-3">
              <Users className="size-5" />
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-muted">
                Exemplo de partida
              </p>
            </div>

            <ul className="mt-6 space-y-4 text-sm leading-7 text-muted">
              <li>1. o host compartilha o codigo ou QR code</li>
              <li>2. os jogadores entram e aparecem na lista</li>
              <li>3. quando houver participantes suficientes, o host inicia o jogo</li>
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/join"
                className="rounded-full border border-line px-5 py-3 text-sm font-bold"
              >
                <span className="inline-flex items-center gap-2">
                  <ArrowLeft className="size-4" />
                  Voltar
                </span>
              </Link>
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}
