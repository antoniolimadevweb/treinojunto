import { criarClienteNavegador } from "./supabase";

export type Assinatura = {
  ativa: boolean;
  em_teste: boolean;
  trial_ate: string | null;
  status: string | null;
  ate: string | null;
};

// Link da página de pagamento da Cakto (definido na Vercel).
export const urlCheckout = process.env.NEXT_PUBLIC_CAKTO_CHECKOUT_URL ?? "";

export async function carregarAssinatura(): Promise<Assinatura | null> {
  const { data, error } = await criarClienteNavegador().rpc("minha_assinatura");
  if (error || !data) return null;
  const linha = Array.isArray(data) ? data[0] : data;
  return (linha as Assinatura | undefined) ?? null;
}

export const dataCurta = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR") : "";
