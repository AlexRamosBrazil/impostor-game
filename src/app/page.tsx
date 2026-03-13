import Link from "next/link";
import { DoorOpen, EyeOff, QrCode, Radio, ScrollText, TimerReset } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { CtaPanel } from "@/components/cta-panel";
import { FeatureCard } from "@/components/feature-card";
import { GAME_LIMITS } from "@/config/game";

const features = [
  {
    title: "Sala por codigo",
    description:
      "Um host cria a partida e compartilha um codigo curto ou QR code para entrada rapida em qualquer celular.",
    icon: <DoorOpen className="size-5" />,
  },
  {
    title: "Papel secreto",
    description:
      "Cada jogador visualiza somente a propria funcao. O servidor sorteia e protege a leitura dos dados sensiveis.",
    icon: <EyeOff className="size-5" />,
  },
  {
    title: "Presenca em tempo real",
    description:
      "Lobby e rodada sincronizados por WebSocket, com reconexao automatica e menos latencia.",
    icon: <Radio className="size-5" />,
  },
  {
    title: "Nova rodada imediata",
    description:
      "A sala se mantem viva entre rodadas, com reaproveitamento dos jogadores conectados e configuracoes do host.",
    icon: <TimerReset className="size-5" />,
  },
  {
    title: "Entrada por QR code",
    description:
      "O host pode compartilhar um link rapido para entrada direta na sala pelo celular.",
    icon: <QrCode className="size-5" />,
  },
  {
    title: "Historico da sala",
    description:
      "As partidas encerradas ficam registradas com vencedor, palavra, categoria e quantidade de rodadas.",
    icon: <ScrollText className="size-5" />,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="page-shell mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-20 lg:px-8">
        <section className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <div className="space-y-6">
            <span className="eyebrow">Multiplayer social</span>
            <h2 className="max-w-4xl text-5xl font-black tracking-[-0.05em] sm:text-6xl">
              O jogo de deducao agora funciona com cada jogador no proprio aparelho.
            </h2>
            <p className="max-w-2xl text-lg leading-8 text-muted">
              Jogo do Impostor evolui a dinamica local para uma experiencia online
              sincronizada: lobby ao vivo, papel secreto individual, votacao e replay rapido.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/create"
                className="rounded-full bg-accent px-6 py-3 text-sm font-bold text-white transition hover:bg-accent-strong"
              >
                Criar uma sala
              </Link>
              <Link
                href="/join"
                className="rounded-full border border-line px-6 py-3 text-sm font-bold transition hover:bg-black/5 dark:hover:bg-white/5"
              >
                Entrar com codigo
              </Link>
            </div>
          </div>

          <aside className="panel grid-noise rounded-[32px] p-6 sm:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Escopo do MVP
            </p>
            <div className="mt-6 space-y-5">
              <div>
                <p className="text-4xl font-black">{GAME_LIMITS.minPlayers}+</p>
                <p className="mt-1 text-sm text-muted">Jogadores para iniciar a rodada</p>
              </div>
              <div className="border-t border-line pt-5">
                <p className="text-4xl font-black">1</p>
                <p className="mt-1 text-sm text-muted">Impostor por rodada no MVP</p>
              </div>
              <div className="border-t border-line pt-5">
                <p className="text-4xl font-black">Realtime</p>
                <p className="mt-1 text-sm text-muted">
                  Presenca, transicao de fase e votacao sincronizadas
                </p>
              </div>
            </div>
          </aside>
        </section>

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </section>

        <section id="spec" className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="panel rounded-[28px] p-8">
            <span className="eyebrow">Funcionamento do jogo</span>
            <ol className="mt-6 space-y-4 text-sm leading-7 text-muted">
              <li>1. Um jogador cria a sala, escolhe as configuracoes e compartilha o codigo ou QR code.</li>
              <li>2. Todos entram com seu apelido e aguardam o host iniciar a partida.</li>
              <li>3. O sistema sorteia a categoria, a palavra secreta e quem sera impostor.</li>
              <li>4. Civis veem a categoria e a palavra; impostores veem apenas a categoria.</li>
              <li>5. O grupo discute para descobrir quem nao sabe a palavra sem entregar a resposta com facilidade.</li>
              <li>6. Na votacao, cada jogador escolhe um suspeito ou vota em branco.</li>
              <li>7. Se todos os impostores forem eliminados, os jogadores vencem; se os impostores sobreviverem ou acertarem a palavra, eles vencem.</li>
            </ol>
          </div>

          <CtaPanel />
        </section>
      </main>
    </div>
  );
}
