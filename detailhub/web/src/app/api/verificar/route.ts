import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/nav';

// Segunda etapa do login: recebe o formulário da página /verificar (envio direto, sem depender do endereço
// que está na barra do navegador), confere o código do aplicativo e segue para onde a pessoa ia.
export async function POST(req: NextRequest) {
  const f = await req.formData();
  const next = destinoSeguro(f.get('next'));
  const codigo = String(f.get('codigo') ?? '').replace(/\D/g, '');
  const volta = (erro: string) => NextResponse.redirect(new URL(`/verificar?next=${encodeURIComponent(next)}&erro=${erro}`, req.url), 303);
  if (codigo.length !== 6) return volta('formato');
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  // Sem sessão aqui, logo depois de digitar a senha: o navegador está com cookies antigos atrapalhando.
  // Limpa e pede para entrar de novo (sem isso a pessoa ficava presa voltando para o login).
  if (!user) return NextResponse.redirect(new URL(`/limpar-sessao?next=${encodeURIComponent(next)}`, req.url), 303);
  const { data } = await sb.auth.mfa.listFactors();
  const fator = data?.totp?.[0];
  if (!fator) return NextResponse.redirect(new URL(next, req.url), 303);
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo });
  if (error) return volta('codigo');
  return NextResponse.redirect(new URL(next, req.url), 303);
}
