"use client";

import { useEffect, useState } from "react";
import Shell from "../Shell";
import FotoPerfil from "../../FotoPerfil";
import Lembretes from "../../Lembretes";
import { criarClienteNavegador } from "../../lib/supabase";
import { useAluno } from "../useAluno";

export default function PerfilDoAluno() {
  const d = useAluno();
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    criarClienteNavegador()
      .auth.getUser()
      .then(({ data }) => {
        setUid(data.user?.id ?? null);
        setEmail(data.user?.email ?? "");
      });
  }, []);

  return (
    <Shell dados={d}>
      {d.aluno && (
        <>
          <h1>Meu perfil</h1>
          <p className="sub">Sua foto aparece para o seu personal.</p>
          <section className="card">
            {uid ? <FotoPerfil uid={uid} nome={d.aluno.nome} /> : <p className="sub">Carregando...</p>}
            <p style={{ marginBottom: 0 }}><b>{d.aluno.nome}</b><br /><span className="sub">{email}</span></p>
          </section>
          <div style={{ marginTop: 16 }}><Lembretes /></div>
        </>
      )}
    </Shell>
  );
}
