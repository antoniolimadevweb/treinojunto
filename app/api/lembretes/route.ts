import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { configurarVapid, enderecoPushPermitido } from "../../lib/pushServidor";

const FUSO = "America/Sao_Paulo";
const DIAS: Record<string, string> = {
  Sun: "Domingo", Mon: "Segunda", Tue: "Terça", Wed: "Quarta", Thu: "Quinta", Fri: "Sexta", Sat: "Sábado",
};

type Inscricao = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string };
type AlunoLinha = { id: string; user_id: string | null; trainer_id: string; status: string };
type Aviso = { userId: string; titulo: string; corpo: string; url: string };

// Rotina diária, chamada pela Vercel. Só roda com o segredo correto.
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const urlBanco = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!urlBanco || !chaveAdmin || !configurarVapid()) {
    return NextResponse.json({ erro: "configuração incompleta" }, { status: 500 });
  }
  const admin = createClient(urlBanco, chaveAdmin, { auth: { persistSession: false, autoRefreshToken: false } });

  const agora = new Date();
  const formatoData = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO });
  const hoje = formatoData.format(agora);
  const diaHoje = DIAS[new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short" }).format(agora)];
  const limite = formatoData.format(new Date(agora.getTime() - 14 * 86400000));
  const diasEntre = (ate: string, de: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86400000);

  const { data: insc } = await admin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth");
  const inscricoes = (insc ?? []) as Inscricao[];
  if (inscricoes.length === 0) return NextResponse.json({ dia: diaHoje, avisos: 0, enviados: 0 });
  const porUsuario = new Map<string, Inscricao[]>();
  for (const i of inscricoes) porUsuario.set(i.user_id, [...(porUsuario.get(i.user_id) ?? []), i]);

  const [al, tr, lg] = await Promise.all([
    admin.from("students").select("id,user_id,trainer_id,status"),
    admin.from("workouts").select("nome,student_id").eq("dia_semana", diaHoje),
    admin.from("workout_logs").select("student_id,data").gte("data", limite),
  ]);
  const alunos = (al.data ?? []) as AlunoLinha[];
  const treinos = (tr.data ?? []) as { nome: string; student_id: string }[];
  const logs = (lg.data ?? []) as { student_id: string; data: string }[];

  const avisos: Aviso[] = [];

  // Alunos: lembrete do treino do dia, se ainda não treinaram hoje.
  for (const s of alunos) {
    if (!s.user_id || s.status === "inativo") continue;
    const treino = treinos.find((t) => t.student_id === s.id);
    const treinou = logs.some((l) => l.student_id === s.id && l.data === hoje);
    if (treino && !treinou) {
      avisos.push({ userId: s.user_id, titulo: `Hoje é dia do ${treino.nome}`, corpo: "Bora treinar? Toque para abrir.", url: "/aluno/treinos" });
    }
  }

  // Personais: resumo das segundas-feiras, com os alunos parados há 5 dias ou mais.
  if (diaHoje === "Segunda") {
    const parados = new Map<string, number>();
    for (const s of alunos) {
      if (s.status === "inativo") continue;
      const datas = logs.filter((l) => l.student_id === s.id).map((l) => l.data).sort();
      const ultima = datas[datas.length - 1];
      if (!ultima || diasEntre(hoje, ultima) >= 5) parados.set(s.trainer_id, (parados.get(s.trainer_id) ?? 0) + 1);
    }
    parados.forEach((n, personalId) => {
      avisos.push({
        userId: personalId,
        titulo: "Alunos precisando de atenção",
        corpo: `${n} ${n === 1 ? "aluno está" : "alunos estão"} sem treinar há 5 dias ou mais.`,
        url: "/",
      });
    });
  }

  let enviados = 0;
  let removidas = 0;
  for (const aviso of avisos) {
    for (const sub of porUsuario.get(aviso.userId) ?? []) {
      if (!enderecoPushPermitido(sub.endpoint)) continue;
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ titulo: aviso.titulo, corpo: aviso.corpo, url: aviso.url })
        );
        enviados++;
      } catch (e) {
        const codigo = (e as { statusCode?: number }).statusCode;
        if (codigo === 404 || codigo === 410) {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
          removidas++;
        }
      }
    }
  }
  return NextResponse.json({ dia: diaHoje, avisos: avisos.length, enviados, removidas });
}
