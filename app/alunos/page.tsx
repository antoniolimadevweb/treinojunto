"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Sidebar from "../Sidebar";
import Avatar from "../Avatar";
import AvisoAssinatura from "../AvisoAssinatura";
import { criarClienteNavegador } from "../lib/supabase";
import { STATUS, iniciais, paraNumero, type Aluno, type StatusAluno } from "../lib/alunos";

type Filtro = "todos" | "ativo" | "inativo";

export default function Alunos() {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [contato, setContato] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [altura, setAltura] = useState("");
  const [status, setStatus] = useState<StatusAluno>("em_acompanhamento");
  const [consentimento, setConsentimento] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    const { data, error } = await criarClienteNavegador()
      .from("students")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setErroLista("Não foi possível carregar os alunos.");
    else {
      setAlunos((data ?? []) as Aluno[]);
      setErroLista("");
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const alturaNum = paraNumero(altura);
    if (alturaNum !== null && (Number.isNaN(alturaNum) || alturaNum < 0.5 || alturaNum > 2.5)) {
      setErro("Informe a altura em metros, por exemplo 1,65.");
      return;
    }
    if (!consentimento) {
      setErro("Confirme que o aluno autorizou o registro dos dados.");
      return;
    }
    setSalvando(true);
    const { error } = await criarClienteNavegador().from("students").insert({
      nome: nome.trim(),
      contato: contato.trim() || null,
      objetivo: objetivo.trim() || null,
      altura_m: alturaNum,
      status,
      consentimento_em: new Date().toISOString(),
    });
    setSalvando(false);
    if (error) {
      setErro("Não foi possível salvar. Tente novamente.");
      return;
    }
    setNome(""); setContato(""); setObjetivo(""); setAltura(""); setStatus("em_acompanhamento");
    setConsentimento(false);
    setAberto(false);
    await carregar();
  }

  const lista = alunos.filter(
    (a) => filtro === "todos" || (filtro === "inativo" ? a.status === "inativo" : a.status !== "inativo")
  );

  return (
    <div className="app">
      <Sidebar />
      <main>
        <AvisoAssinatura />
        <div className="top">
          <div>
            <h1>Alunos</h1>
            <p>Cadastre e acompanhe os seus alunos.</p>
          </div>
          <button className="btn" type="button" onClick={() => setAberto(!aberto)}>
            {aberto ? "Fechar" : "+ Novo aluno"}
          </button>
        </div>

        {aberto && (
          <form className="card" onSubmit={salvar} style={{ marginBottom: 16 }}>
            <h2>Novo aluno</h2>
            <p className="sub">Preencha os dados básicos. Dá para completar depois.</p>
            <div className="formgrid">
              <label className="f full">Nome
                <input className="in" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} />
              </label>
              <label className="f">Contato (telefone ou e-mail)
                <input className="in" value={contato} onChange={(e) => setContato(e.target.value)} maxLength={120} />
              </label>
              <label className="f">Altura (m)
                <input className="in" inputMode="decimal" placeholder="1,65" value={altura} onChange={(e) => setAltura(e.target.value)} />
              </label>
              <label className="f">Objetivo
                <input className="in" value={objetivo} onChange={(e) => setObjetivo(e.target.value)} maxLength={160} />
              </label>
              <label className="f">Situação
                <select className="in" value={status} onChange={(e) => setStatus(e.target.value as StatusAluno)}>
                  {(Object.keys(STATUS) as StatusAluno[]).map((s) => (
                    <option key={s} value={s}>{STATUS[s].rotulo}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="check" style={{ marginTop: 14 }}>
              <input type="checkbox" checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)} />
              <span>
                Confirmo que o aluno foi informado e autorizou o registro dos seus dados, inclusive dados de saúde (peso, medidas e avaliações físicas).
              </span>
            </label>
            {erro && <p className="msg erro" role="alert">{erro}</p>}
            <div className="formacts">
              <button className="btn" type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar aluno"}</button>
              <button className="btn sec" type="button" onClick={() => setAberto(false)}>Cancelar</button>
            </div>
          </form>
        )}

        <section className="card">
          <div className="tabs" role="group" aria-label="Filtrar alunos">
            {(["todos", "ativo", "inativo"] as Filtro[]).map((f) => (
              <button key={f} type="button" className="tab" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
                {f === "todos" ? "Todos" : f === "ativo" ? "Ativos" : "Inativos"}
              </button>
            ))}
          </div>
          <ul className="list">
            {carregando && <li className="empty">Carregando...</li>}
            {erroLista && <li className="empty">{erroLista}</li>}
            {!carregando && !erroLista && lista.length === 0 && (
              <li className="empty">
                {alunos.length === 0
                  ? "Você ainda não tem alunos. Clique em “Novo aluno” para cadastrar o primeiro."
                  : "Nenhum aluno nesta lista."}
              </li>
            )}
            {lista.map((a) => (
              <li key={a.id}>
                <Avatar uid={a.user_id} nome={a.nome} />
                <div className="who">
                  <b>{a.nome}</b>
                  <span className={`st ${STATUS[a.status].cor}`}>{STATUS[a.status].rotulo}</span>
                  {a.objetivo && <small style={{ display: "block", color: "var(--muted)" }}>{a.objetivo}</small>}
                </div>
                <Link className="ghost" href={`/alunos/${a.id}`}>Ver perfil</Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
