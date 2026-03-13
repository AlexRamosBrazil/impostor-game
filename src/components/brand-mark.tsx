import { ShieldAlert } from "lucide-react";

export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-11 items-center justify-center rounded-2xl bg-accent text-white shadow-[0_12px_30px_-16px_var(--glow)]">
        <ShieldAlert className="size-5" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-muted">
          Tempo real
        </p>
        <h1 className="text-lg font-black uppercase tracking-[0.16em]">
          Jogo do Impostor
        </h1>
      </div>
    </div>
  );
}
