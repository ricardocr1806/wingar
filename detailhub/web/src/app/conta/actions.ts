'use server';
import { supabaseServer } from '@/lib/supabase/server';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/config';
import { mensagemErro } from '@/lib/erros';

export type Estado = { erro?: string; ok?: string };

const senhaForte = (s: string) => s.length >= 8 && /[a-zA-Z]/.test(s) && /\d/.test(s);

export async function salvarNome(_: Estado, f: FormData): Promise<Estado> {
  const nome = String(f.get('nome') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (nome.length < 2) return { erro: 'Informe seu nome.' };
  const sb = await supabaseServer();
  const { error } = await sb.auth.updateUser({ data: { full_name: nome } });
  if (error) return { erro: mensagemErro(error) };
  return { ok: 'Nome salvo.' };
}

// Confere a senha atual sem mexer na sessão aberta: entra num login à parte e encerra esse login em seguida.
async function senhaConfere(email: string, senha: string) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: senha }),
  });
  if (!r.ok) return false;
  const j = (await r.json().catch(() => ({}))) as { access_token?: string };
  if (j.access_token) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${j.access_token}` } }).catch(() => {});
  }
  return true;
}

export async function trocarSenha(_: Estado, f: FormData): Promise<Estado> {
  const atual = String(f.get('atual') ?? '');
  const nova = String(f.get('senha') ?? '');
  if (!senhaForte(nova)) return { erro: 'A senha nova precisa ter pelo menos 8 caracteres, com letras e números.' };
  if (nova !== String(f.get('confirmar') ?? '')) return { erro: 'As duas senhas novas não são iguais.' };
  if (nova === atual) return { erro: 'A senha nova precisa ser diferente da atual.' };
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return { erro: 'Sua sessão terminou. Entre de novo para trocar a senha.' };
  if (!(await senhaConfere(user.email, atual))) return { erro: 'A senha atual não confere.' };
  const { error } = await sb.auth.updateUser({ password: nova });
  if (error) return { erro: mensagemErro(error) };
  return { ok: 'Senha trocada. Use a senha nova no próximo login.' };
}
