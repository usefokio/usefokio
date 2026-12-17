import { NextResponse } from "next/server";
import { enviarEmailRecuperacao } from "@/lib/auth/recuperacaoSenha";
import { rateLimitOk, clientIp } from "@/lib/rate-limit";

// Pedido público de "esqueci minha senha". Sempre responde ok (não revela se o e-mail existe).
export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({})) as { email?: string };
  const e = (email ?? "").trim().toLowerCase();
  if (!e || !/^\S+@\S+\.\S+$/.test(e)) return NextResponse.json({ error: "Informe um email válido." }, { status: 400 });

  const ip = clientIp(req);
  if (!(await rateLimitOk(`recuperar-senha:ip:${ip}`, 10, 3600)) || !(await rateLimitOk(`recuperar-senha:email:${e}`, 3, 3600))) {
    return NextResponse.json({ error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." }, { status: 429 });
  }

  try {
    await enviarEmailRecuperacao(e);
  } catch (err) {
    console.error("[recuperar-senha]", err);
    return NextResponse.json({ error: "Não foi possível enviar o email agora. Tente de novo em instantes." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
