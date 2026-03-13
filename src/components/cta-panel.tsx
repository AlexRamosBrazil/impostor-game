import Link from "next/link";

export function CtaPanel() {
  return (
    <section className="panel-strong rounded-[32px] p-8 lg:p-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <span className="eyebrow">Pronto para jogar?</span>
          <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            Reuna a turma e comece uma nova partida agora.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted">
            Crie uma sala para ser o host ou entre com um codigo para participar.
            Cada jogador recebe seu papel em segredo e a partida acontece em tempo real.
          </p>
        </div>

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
    </section>
  );
}
