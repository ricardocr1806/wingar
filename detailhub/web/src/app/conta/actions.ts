'use server';
import { supabaseServer } from '@/lib/supabase/server';
import { mudarEmail, mudarNome, mudarSenha, type Resultado } from '@/lib/conta';

export type Estado = Resultado;

export async function salvarNome(_: Estado, f: FormData): Promise<Estado> {
  return mudarNome(await supabaseServer(), f.get('nome'));
}

export async function trocarSenha(_: Estado, f: FormData): Promise<Estado> {
  return mudarSenha(await supabaseServer(), f.get('atual'), f.get('senha'), f.get('confirmar'));
}

export async function trocarEmail(_: Estado, f: FormData): Promise<Estado> {
  return mudarEmail(await supabaseServer(), f.get('email'), f.get('senha'));
}
