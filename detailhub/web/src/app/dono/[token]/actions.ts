'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

export async function aceitarDono(f: FormData) {
  const token = String(f.get('token') ?? '');
  const sb = await supabaseServer();
  const { error } = await sb.rpc('aceitar_convite_dono', { p_token: token });
  if (error) redirect(`/dono/${encodeURIComponent(token)}?erro=${encodeURIComponent(error.message)}`);
  redirect('/conta/seguranca?dono=1');
}
