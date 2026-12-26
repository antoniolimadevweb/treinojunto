"use client";

import { useEffect, useState } from "react";
import { ativarPush, desativarPush, enviarTeste, estadoAtual, type EstadoPush } from "./lib/push";

export default function Lembretes() {
  const [estado, setEstado] = useState<EstadoPush>("carregando");
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    estadoAtual().then(setEstado);
  }, []);

  async function ativar() {
    setErro("");
    setMsg("");
    setOcupado(true);
    try {
      await ativarPush();
      setEstado("ativo");
      setMsg("Lembretes ativados neste aparelho.");
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      if (m === "negado") {
        setEstado("negado");
        setErro("A permissão foi negada. Libere as notificações do site nas configurações do navegador.");
      } else if (m === "config") {
        setErro("Os lembretes ainda não foram configurados no servidor.");
      } else {
        setErro("Não foi possível ativar os lembretes. Tente de novo.");
      }
    }
    setOcupado(false);
  }

  async function desativar() {
    setOcupado(true);
    await desativarPush();
    setEstado("inativo");
    setMsg("Lembretes desativados neste aparelho.");
    setOcupado(false);
  }

  async function testar() {
    setErro("");
    setMsg("");
    setOcupado(true);
    const ok = await enviarTeste();
    setOcupado(false);
    if (ok) setMsg("Enviamos um aviso de teste. Ele deve chegar em alguns segundos.");
    else setErro("Não foi possível enviar o teste.");
  }

  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>Lembretes no celular</h2>
      {estado === "carregando" && <p className="sub">Verificando...</p>}
      {estado === "nao-suportado" && (
        <p className="sub" style={{ margin: 0 }}>Este navegador não oferece notificações. Tente pelo Chrome, no Android, ou instale o site na tela inicial.</p>
      )}
      {estado === "ios-instalar" && (
        <p className="sub" style={{ margin: 0 }}>
          No iPhone, primeiro adicione o TreinoJunto à tela de início: toque em Compartilhar e depois em “Adicionar à Tela de Início”. Abra o site por esse ícone e volte aqui para ativar os lembretes.
        </p>
      )}
      {estado === "negado" && (
        <p className="sub" style={{ margin: 0 }}>As notificações estão bloqueadas para este site. Libere nas configurações do navegador e recarregue a página.</p>
      )}
      {estado === "inativo" && (
        <>
          <p className="sub">Receba avisos no celular, como o lembrete do treino do dia, mesmo com o site fechado.</p>
          <button className="btn" type="button" onClick={ativar} disabled={ocupado}>{ocupado ? "Ativando..." : "Ativar lembretes"}</button>
        </>
      )}
      {estado === "ativo" && (
        <>
          <p className="sub">Os lembretes estão ativos neste aparelho.</p>
          <div className="formacts" style={{ marginTop: 0 }}>
            <button className="btn sec" type="button" onClick={testar} disabled={ocupado}>Enviar aviso de teste</button>
            <button className="ghost danger" type="button" onClick={desativar} disabled={ocupado}>Desativar</button>
          </div>
        </>
      )}
      {erro && <p className="msg erro" role="alert">{erro}</p>}
      {msg && <p className="msg ok" role="status">{msg}</p>}
    </section>
  );
}
