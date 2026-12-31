"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { criarClienteNavegador } from "./lib/supabase";
import Avatar from "./Avatar";
import TemaToggle from "./TemaToggle";

const NAV = [
  { t: "Dashboard", href: "/", d: "M3 11l9-8 9 8M5 10v10h14V10" },
  { t: "Alunos", href: "/alunos", d: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" },
  { t: "Treinos", href: "/treinos", d: "M4 9v6M7.5 6v12M20 9v6M16.5 6v12M7.5 12h9" },
  { t: "Evolução", href: "/evolucao", d: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { t: "Avaliações", href: "/avaliacoes", d: "M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2zM8 8h8M8 12h8M8 16h5" },
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    criarClienteNavegador()
      .auth.getUser()
      .then(({ data }) => {
        setNome(data.user?.user_metadata?.nome ?? "");
        setUid(data.user?.id ?? null);
      });
  }, []);

  async function sair() {
    await criarClienteNavegador().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const nomeExibido = nome || "Personal Trainer";

  return (
    <>
      <div className="topo-mobile">
        <Link href="/perfil" aria-label="Meu perfil"><Avatar uid={uid} nome={nomeExibido} /></Link>
        <b>{nomeExibido}</b>
        <button type="button" className="ghost" onClick={sair}>Sair</button>
      </div>
      <aside className="side">
        <div className="logo">
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M5 11v10M9 8v16M27 11v10M23 8v16M9 16h14" />
          </svg>
          <span>Treino<b>Junto</b></span>
        </div>
        <nav className="nav" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.t} href={n.href} aria-current={(n.href === "/" ? path === "/" : path.startsWith(n.href)) ? "page" : undefined}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={n.d} />
              </svg>
              {n.t}
            </Link>
          ))}
        </nav>
        <TemaToggle className="tema-side" />
        <div className="me">
          <Link href="/perfil" aria-label="Meu perfil"><Avatar uid={uid} nome={nomeExibido} /></Link>
          <div><b><Link href="/perfil">{nomeExibido}</Link></b><button type="button" className="sair" onClick={sair}>Sair</button><Link href="/assinatura" className="sair" style={{ display: "block" }}>Assinatura</Link></div>
        </div>
      </aside>
    </>
  );
}
