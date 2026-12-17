import { createAdminClient } from "@/lib/supabase/admin";
import { getResend, FROM_DEFAULT, APP_URL } from "@/lib/email/resend";

/**
 * Gera o link de redefinição de senha no servidor e envia pelo nosso e-mail (Resend).
 *
 * Por que não usar resetPasswordForEmail do navegador: aquele fluxo (PKCE) guarda um código no
 * navegador que pediu o link. Se a pessoa abre o e-mail em outro aparelho/navegador (ex.: app do
 * Gmail no celular), o link cai em "link inválido". Aqui o link leva o token_hash, que o
 * /auth/callback valida em qualquer navegador. E sai pelo remetente do UseFokio, não pelo SMTP
 * padrão do Supabase (limite baixo de envio e cai no spam).
 *
 * Retorna "nao_encontrado" se o e-mail não tem conta.
 */
export async function enviarEmailRecuperacao(email: string): Promise<"ok" | "nao_encontrado"> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error || !data?.properties?.hashed_token) {
    if (error && /not.?found|no user/i.test(error.message)) return "nao_encontrado";
    throw new Error(error?.message ?? "Falha ao gerar o link de recuperação");
  }

  const link = `${APP_URL}/auth/callback?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=/login/nova-senha`;

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
    <h2 style="margin:0 0 12px;font-size:20px">Redefinir sua senha</h2>
    <p style="font-size:14px;line-height:1.6;margin:0 0 20px">
      Recebemos um pedido para criar uma nova senha na sua conta do UseFokio. Clique no botão abaixo para escolher a nova senha.
    </p>
    <p style="margin:0 0 24px">
      <a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#111;color:#fff;font-size:14px;font-weight:700;text-decoration:none">Criar nova senha</a>
    </p>
    <p style="font-size:12px;line-height:1.6;color:#666;margin:0">
      O link vale por 1 hora e só pode ser usado uma vez. Se você não pediu, ignore este e-mail: sua senha continua a mesma.
    </p>
  </div>`;

  await getResend().emails.send({ from: FROM_DEFAULT, to: email, subject: "Redefinir sua senha do UseFokio", html });
  return "ok";
}
