import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/config';
import { mensagemErro } from '@/lib/erros';

export type Resultado = { erro?: string; ok?: string };

const senhaForte = (s: string) => s.length >= 8 && /[a-zA-Z]/.test(s) && /\d/.test(s);

export async function mudarNome(sb: SupabaseClient, bruto: unknown): Promise<Resultado> {
  const nome = String(bruto ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (nome.length < 2) return { erro: 'Informe seu nome.' };
  const { data, error } = await sb.auth.updateUser({ data: { full_name: nome } });
  if (error) return { erro: mensagemErro(error) };
  // O nome também aparece na lista de colaboradores e no histórico de alterações (tabela perfis).
  if (data.user) await sb.from('perfis').update({ nome }).eq('user_id', data.user.id);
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

export async function mudarSenha(sb: SupabaseClient, atual: unknown, nova: unknown, confirmar: unknown): Promise<Resultado> {
  const a = String(atual ?? ''), n = String(nova ?? '');
  if (!senhaForte(n)) return { erro: 'A senha nova precisa ter pelo menos 8 caracteres, com letras e números.' };
  if (n !== String(confirmar ?? '')) return { erro: 'As duas senhas novas não são iguais.' };
  if (n === a) return { erro: 'A senha nova precisa ser diferente da atual.' };
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return { erro: 'Sua sessão terminou. Entre de novo para trocar a senha.' };
  const temSenha = (user.identities ?? []).some((i) => i.provider === 'email');
  if (temSenha && !(await senhaConfere(user.email, a))) return { erro: 'A senha atual não confere.' };
  const { error } = await sb.auth.updateUser({ password: n });
  if (error) return { erro: mensagemErro(error) };
  return { ok: 'Senha trocada. Use a senha nova no próximo login.' };
}

/** Troca de e-mail: confere a senha e manda o link de confirmação. A troca só vale depois de confirmar. */
export async function mudarEmail(sb: SupabaseClient, novoBruto: unknown, senha: unknown): Promise<Resultado> {
  const novo = String(novoBruto ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo)) return { erro: 'Digite um e-mail válido.' };
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return { erro: 'Sua sessão terminou. Entre de novo para trocar o e-mail.' };
  if (novo === user.email.toLowerCase()) return { erro: 'Esse já é o seu e-mail de acesso.' };
  const temSenha = (user.identities ?? []).some((i) => i.provider === 'email');
  if (temSenha && !(await senhaConfere(user.email, String(senha ?? '')))) return { erro: 'A senha atual não confere.' };
  const { error } = await sb.auth.updateUser({ email: novo }, { emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent('/conta')}` });
  if (error) return { erro: mensagemErro(error) };
  return { ok: `Enviamos um link de confirmação para ${novo}. A troca só vale depois de abrir o link (o e-mail atual também pode receber um aviso para confirmar). Até lá, continue entrando com ${user.email}.` };
}

/** Mantém o e-mail da tabela perfis igual ao da conta (depois de uma troca confirmada). */
export async function acertarPerfil(sb: SupabaseClient, id: string, email: string) {
  await sb.from('perfis').update({ email: email.toLowerCase() }).eq('user_id', id).neq('email', email.toLowerCase());
}
