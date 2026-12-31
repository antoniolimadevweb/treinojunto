import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type Regra = { status: string; ate: "mais35" | "agora" | "manter" };

// O que cada aviso da Cakto faz com o acesso do personal.
// "mais35": libera por 35 dias (um mês de plano mais uma folga de 4 dias).
const REGRAS: Record<string, Regra> = {
  purchase_approved: { status: "ativa", ate: "mais35" },
  subscription_created: { status: "ativa", ate: "mais35" },
  subscription_renewed: { status: "ativa", ate: "mais35" },
  subscription_late_recovered: { status: "ativa", ate: "mais35" },
  subscription_resumed: { status: "ativa", ate: "mais35" },
  subscription_late: { status: "atrasada", ate: "manter" },
  subscription_renewal_refused: { status: "atrasada", ate: "manter" },
  subscription_canceled: { status: "cancelada", ate: "manter" },
  subscription_paused: { status: "pausada", ate: "agora" },
  refund: { status: "bloqueada", ate: "agora" },
  chargeback: { status: "bloqueada", ate: "agora" },
};

function igual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  const segredo = process.env.CAKTO_WEBHOOK_SECRET;
  const urlBanco = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!segredo || !urlBanco || !chaveAdmin) {
    return NextResponse.json({ erro: "configuração incompleta" }, { status: 500 });
  }

  const bruto = await request.text();
  let corpo: { secret?: string; event?: string; data?: unknown };
  try {
    corpo = JSON.parse(bruto);
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  // 1) Assinatura no cabeçalho (preferida). 2) Segredo dentro do corpo.
  let valido = false;
  const timestamp = request.headers.get("x-cakto-timestamp");
  const assinatura = request.headers.get("x-cakto-signature");
  if (timestamp && assinatura && Math.abs(Date.now() / 1000 - Number(timestamp)) <= 300) {
    const esperado =
      "v1=" + crypto.createHmac("sha256", segredo).update(`${timestamp}.`).update(bruto).digest("hex");
    valido = assinatura.split(",").some((parte) => igual(parte.trim(), esperado));
  }
  if (!valido) valido = igual(String(corpo.secret ?? ""), segredo);
  if (!valido) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });

  const evento = String(corpo.event ?? "");
  const regra = REGRAS[evento];
  const dado = (Array.isArray(corpo.data) ? corpo.data[0] : corpo.data) as
    | { customer?: { email?: string }; product?: { id?: string; short_id?: string } }
    | undefined;
  const email = String(dado?.customer?.email ?? "").trim().toLowerCase();

  // Se definido, só vale o produto do TreinoJunto (a conta pode ter outros produtos).
  const produto = process.env.CAKTO_PRODUCT_ID;
  if (produto && dado?.product?.id !== produto && dado?.product?.short_id !== produto) {
    return NextResponse.json({ ok: true, ignorado: "outro produto" });
  }
  if (!regra || !email) return NextResponse.json({ ok: true, ignorado: evento });

  const admin = createClient(urlBanco, chaveAdmin, { auth: { persistSession: false, autoRefreshToken: false } });
  const agora = new Date();
  const { data: atual } = await admin.from("assinaturas").select("ate").eq("email", email).maybeSingle();

  let ate: Date;
  if (regra.ate === "mais35") ate = new Date(agora.getTime() + 35 * 86400000);
  else if (regra.ate === "agora") ate = agora;
  else ate = atual?.ate ? new Date(atual.ate as string) : agora;

  const { error } = await admin
    .from("assinaturas")
    .upsert(
      { email, status: regra.status, ate: ate.toISOString(), atualizado_em: agora.toISOString() },
      { onConflict: "email" }
    );
  if (error) {
    console.error("Falha ao gravar assinatura", error.message);
    return NextResponse.json({ erro: "falha ao gravar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, evento, status: regra.status });
}
