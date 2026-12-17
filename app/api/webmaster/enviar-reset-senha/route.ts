import { NextResponse } from "next/server";
import { verificarWebmaster } from "@/lib/webmaster/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { enviarEmailRecuperacao } from "@/lib/auth/recuperacaoSenha";

// Webmaster envia o e-mail de redefinição de senha para um fotógrafo.
export async function POST(req: Request) {
  if (!(await verificarWebmaster(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { fotografo_id } = await req.json().catch(() => ({})) as { fotografo_id?: string };
  if (!fotografo_id) return NextResponse.json({ error: "fotografo_id obrigatório" }, { status: 400 });

  // E-mail de login (auth), não o e-mail de contato da empresa
  const { data, error } = await createAdminClient().auth.admin.getUserById(fotografo_id);
  const email = data?.user?.email;
  if (error || !email) return NextResponse.json({ error: "Usuário sem e-mail de login." }, { status: 404 });

  try {
    const r = await enviarEmailRecuperacao(email);
    if (r === "nao_encontrado") return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, email });
}
