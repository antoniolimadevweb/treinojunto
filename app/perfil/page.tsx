"use client";

import { useEffect, useState } from "react";
import Sidebar from "../Sidebar";
import FotoPerfil from "../FotoPerfil";
import Lembretes from "../Lembretes";
import { criarClienteNavegador } from "../lib/supabase";

export default function MeuPerfil() {
  const [usuario, setUsuario] = useState<{ id: string; nome: string; email: string } | null>(null);

  useEffect(() => {
    criarClienteNavegador()
      .auth.getUser()
      .then(({ data }) => {
        const u = data.user;
        if (u) setUsuario({ id: u.id, nome: u.user_metadata?.nome ?? "", email: u.email ?? "" });
      });
  }, []);

  return (
    <div className="app">
      <Sidebar />
      <main>
        <h1>Meu perfil</h1>
        <p className="sub">Sua foto aparece para os seus alunos.</p>
        <section className="card">
          {usuario ? (
            <>
              <FotoPerfil uid={usuario.id} nome={usuario.nome || "Personal"} />
              <p style={{ marginBottom: 0 }}><b>{usuario.nome || "Personal Trainer"}</b><br /><span className="sub">{usuario.email}</span></p>
            </>
          ) : (
            <p className="sub">Carregando...</p>
          )}
        </section>
        <div style={{ marginTop: 16 }}><Lembretes /></div>
      </main>
    </div>
  );
}
