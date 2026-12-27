import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { configurarVapid, enderecoPushPermitido } from "../../../lib/pushServidor";

// Envia um aviso de teste ao aparelho de quem está logado.
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  const urlBanco = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chavePublica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !urlBanco || !chavePublica) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });

  const { data, error } = await createClient(urlBanco, chavePublica).auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  if (!configurarVapid()) return NextResponse.json({ erro: "configuração incompleta" }, { status: 500 });

  const corpo = (await request.json().catch(() => null)) as
    | { endpoint?: string; keys?: { p256dh?: string; auth?: string } }
    | null;
  const endpoint = corpo?.endpoint;
  const p256dh = corpo?.keys?.p256dh;
  const auth = corpo?.keys?.auth;
  if (!endpoint || !p256dh || !auth || !enderecoPushPermitido(endpoint)) {
    return NextResponse.json({ erro: "dados inválidos" }, { status: 400 });
  }
  try {
    await webpush.sendNotification(
      { endpoint, keys: { p256dh, auth } },
      JSON.stringify({ titulo: "TreinoJunto", corpo: "Os lembretes estão funcionando.", url: "/" })
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ erro: "falha ao enviar" }, { status: 502 });
  }
}
