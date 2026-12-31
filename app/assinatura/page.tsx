"use client";

import { useEffect, useState } from "react";
import Sidebar from "../Sidebar";
import { carregarAssinatura, dataCurta, urlCheckout, type Assinatura } from "../lib/assinatura";
import { criarClienteNavegador } from "../lib/supabase";

export default function PaginaAssinatura() {
  const [a, setA] = useState<Assinatura | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [email, setEmail] = useState("");

  async function atualizar() {
    setCarregando(true);
    setA(await carregarAssinatura());
    setCarregando(false);
  }

  useEffect(() => {
    atualizar();
    criarClienteNavegador()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const pago = a?.ate ? Date.parse(a.ate) >= Date.now() : false;
  const mostrarAssinar = !pago || a?.status === "cancelada" || a?.status === "atrasada";

  let titulo = "Verificando...";
  let texto = "";
  if (a && !carregando) {
    if (pago) {
      titulo = a.status === "cancelada" ? "Assinatura cancelada" : a.status === "atrasada" ? "Pagamento pendente" : "Assinatura ativa";
      texto =
        a.status === "cancelada"
          ? `Seu acesso continua até ${dataCurta(a.ate)}.`
          : a.status === "atrasada"
            ? `Não conseguimos renovar o pagamento. Seu acesso está liberado até ${dataCurta(a.ate)}.`
            : `Acesso liberado até ${dataCurta(a.ate)}. A renovação é automática.`;
    } else if (a.em_teste) {
      titulo = "Teste grátis";
      texto = `Você pode usar tudo até ${dataCurta(a.trial_ate)}.`;
    } else {
      titulo = "Assinatura inativa";
      texto = "Você ainda vê seus dados, mas não consegue cadastrar nem editar até assinar.";
    }
  } else if (!carregando) {
    titulo = "Não foi possível verificar";
    texto = "Tente atualizar a página.";
  }

  return (
    <div className="app">
      <Sidebar />
      <main>
        <h1>Assinatura</h1>
        <p className="sub">Seus alunos usam o TreinoJunto de graça. Quem assina é o personal.</p>
        <section className="card">
          <h2>{titulo}</h2>
          <p className="sub">{texto}</p>
          {mostrarAssinar && !carregando && (
            <>
              {urlCheckout ? (
                <a className="btn" href={urlCheckout} target="_blank" rel="noopener noreferrer">Assinar agora</a>
              ) : (
                <p className="msg erro">O link de pagamento ainda não foi configurado.</p>
              )}
              <p className="sub" style={{ marginTop: 12 }}>
                Importante: no pagamento, use o mesmo e-mail da sua conta{email ? <> (<b>{email}</b>)</> : ""}. É por ele que o acesso é liberado, em poucos instantes.
              </p>
            </>
          )}
          <div className="formacts">
            <button className="btn sec" type="button" onClick={atualizar} disabled={carregando}>Atualizar status</button>
          </div>
        </section>
      </main>
    </div>
  );
}
