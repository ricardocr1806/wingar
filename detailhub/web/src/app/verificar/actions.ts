'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/nav';

export type EstadoCodigo = { erro?: string };

/** Segunda etapa do login: confere o código de 6 dígitos do aplicativo autenticador. */
export async function verificarCodigo(_: EstadoCodigo, f: FormData): Promise<EstadoCodigo> {
  const codigo = String(f.get('codigo') ?? '').replace(/\D/g, '');
  if (codigo.length !== 6) return { erro: 'Digite os 6 números que aparecem no aplicativo.' };
  const sb = await supabaseServer();
  const { data } = await sb.auth.mfa.listFactors();
  const fator = data?.totp?.[0];
  if (!fator) redirect(destinoSeguro(f.get('next')));
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo });
  if (error) return { erro: 'Código incorreto ou vencido. Confira o aplicativo e digite o código que está aparecendo agora.' };
  redirect(destinoSeguro(f.get('next')));
}
