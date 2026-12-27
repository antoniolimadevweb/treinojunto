import * as webpush from "web-push";

// Só enviamos avisos para os serviços de notificação dos navegadores conhecidos.
const HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"];
const SUFIXOS = [".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"];

export function enderecoPushPermitido(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== "https:") return false;
    return HOSTS.includes(u.hostname) || SUFIXOS.some((s) => u.hostname.endsWith(s));
  } catch {
    return false;
  }
}

export function configurarVapid(): boolean {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  const contato = process.env.VAPID_SUBJECT;
  if (!publica || !privada || !contato) return false;
  webpush.setVapidDetails(contato, publica, privada);
  return true;
}
