'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';

export type EstadoCadastro = { erro?: string; fatorId?: string; qr?: string; segredo?: string; ok?: boolean };

/** Começa o cadastro do autenticador: gera o QR code (e o código para digitar, se a câmera não ler). */
export async function iniciarCadastro(): Promise<EstadoCadastro> {
  const sb = await supabaseServer();
  const { data: lista } = await sb.auth.mfa.listFactors();
  for (const f of lista?.all ?? []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'DetailHub', friendlyName: `DetailHub ${new Date().toISOString().slice(0, 16)}` });
  if (error || !data) return { erro: 'Não foi possível começar agora. Tente de novo em instantes.' };
  return { fatorId: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}

/** Confirma o cadastro com o primeiro código do aplicativo. A partir daí, o login pede o código. */
export async function confirmarCadastro(prev: EstadoCadastro, f: FormData): Promise<EstadoCadastro> {
  const codigo = String(f.get('codigo') ?? '').replace(/\D/g, '');
  if (!prev.fatorId) return { erro: 'Comece o cadastro de novo.' };
  if (codigo.length !== 6) return { ...prev, erro: 'Digite os 6 números que aparecem no aplicativo.' };
  const sb = await supabaseServer();
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: prev.fatorId, code: codigo });
  if (error) return { ...prev, erro: 'Código incorreto. Confira se escaneou o QR code certo e digite o código que está aparecendo agora.' };
  revalidatePath('/plataforma/seguranca'); revalidatePath('/conta/seguranca');
  return { ok: true };
}

/** Desativa a verificação em duas etapas (só funciona numa sessão que já passou pelo código). */
export async function desativar(): Promise<{ erro?: string; ok?: boolean }> {
  const sb = await supabaseServer();
  const { data } = await sb.auth.mfa.listFactors();
  for (const f of data?.totp ?? []) {
    const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
    if (error) return { erro: 'Para desativar, entre de novo digitando o código do aplicativo.' };
  }
  revalidatePath('/plataforma/seguranca');
  return { ok: true };
}

export type EstadoDono = { erro?: string; link?: string; email?: string };

/** Convite de dono reserva: só para o e-mail informado, uso único, vale 7 dias. */
export async function convidarDono(_: EstadoDono, f: FormData): Promise<EstadoDono> {
  const email = String(f.get('email') ?? '').trim().toLowerCase();
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('criar_convite_dono', { p_email: email });
  if (error || !data) return { erro: error?.message || 'Não foi possível gerar o convite.' };
  return { link: `https://detailhub.com.br/dono/${data}`, email };
}

export async function removerDono(userId: string): Promise<{ erro?: string }> {
  const sb = await supabaseServer();
  const { error } = await sb.rpc('remover_dono', { p_user: userId });
  if (error) return { erro: error.message };
  revalidatePath('/plataforma/seguranca');
  return {};
}
