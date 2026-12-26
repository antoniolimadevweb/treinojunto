import { criarClienteNavegador } from "./supabase";

export type EstadoPush = "carregando" | "nao-suportado" | "ios-instalar" | "negado" | "inativo" | "ativo";

function paraUint8(base64: string) {
  const preenchido = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const bruto = atob(preenchido);
  const saida = new Uint8Array(new ArrayBuffer(bruto.length));
  for (let i = 0; i < bruto.length; i++) saida[i] = bruto.charCodeAt(i);
  return saida;
}

const ehIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent);
const instalado = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export async function estadoAtual(): Promise<EstadoPush> {
  if (ehIos() && !instalado()) return "ios-instalar";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "nao-suportado";
  if (Notification.permission === "denied") return "negado";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  return sub ? "ativo" : "inativo";
}

export async function ativarPush(): Promise<void> {
  const chave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!chave) throw new Error("config");
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") throw new Error("negado");
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraUint8(chave) }));
  const json = sub.toJSON();
  const { error } = await criarClienteNavegador()
    .from("push_subscriptions")
    .upsert({ endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth }, { onConflict: "endpoint" });
  if (error) throw error;
}

export async function desativarPush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  await criarClienteNavegador().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}

export async function enviarTeste(): Promise<boolean> {
  const supabase = criarClienteNavegador();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!token || !sub) return false;
  const resposta = await fetch("/api/push/teste", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(sub.toJSON()),
  });
  return resposta.ok;
}
