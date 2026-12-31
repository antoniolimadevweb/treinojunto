"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { carregarAssinatura, type Assinatura } from "./lib/assinatura";

// Faixa de aviso no topo das telas do personal quando o acesso está acabando ou acabou.
export default function AvisoAssinatura() {
  const [a, setA] = useState<Assinatura | null>(null);

  useEffect(() => {
    carregarAssinatura().then(setA);
  }, []);

  if (!a) return null;
  const pago = a.ate ? Date.parse(a.ate) >= Date.now() : false;
  const diasTeste = a.trial_ate ? Math.ceil((Date.parse(a.trial_ate) - Date.now()) / 86400000) : null;

  if (!a.ativa) {
    return (
      <div className="aviso aviso-erro" role="alert">
        <span>Sua assinatura está inativa. Você ainda vê seus dados, mas não consegue cadastrar nem editar. Assine para continuar.</span>
        <Link className="btn" href="/assinatura">Ver assinatura</Link>
      </div>
    );
  }
  if (!pago && a.em_teste && diasTeste !== null && diasTeste <= 3) {
    return (
      <div className="aviso" role="status">
        <span>Seu teste grátis termina {diasTeste <= 0 ? "hoje" : `em ${diasTeste} ${diasTeste === 1 ? "dia" : "dias"}`}.</span>
        <Link className="btn sec" href="/assinatura">Assinar</Link>
      </div>
    );
  }
  if (a.status === "atrasada") {
    return (
      <div className="aviso" role="status">
        <span>Não conseguimos renovar o pagamento da sua assinatura. Regularize para não perder o acesso.</span>
        <Link className="btn sec" href="/assinatura">Ver assinatura</Link>
      </div>
    );
  }
  return null;
}
