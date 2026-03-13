import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";

export function AppHeader() {
  return (
    <header className="page-shell mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 lg:px-8">
      <Link href="/">
        <BrandMark />
      </Link>

      <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
        <Link href="/create">Criar sala</Link>
        <Link href="/join">Entrar</Link>
        <a href="#spec">Especificacao</a>
      </nav>
    </header>
  );
}
