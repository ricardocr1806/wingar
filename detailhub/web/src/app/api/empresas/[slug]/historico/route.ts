import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { mensagemErro } from '@/lib/erros';

// Histórico de alterações de um registro (ex.: uma venda). Quem pode ver o registro pode ver o histórico dele.
const erro = (msg: string, status = 400) => NextResponse.json({ erro: msg }, { status, headers: { 'cache-control': 'no-store' } });

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return erro('Entre na sua conta.', 401);
  const { data: emp } = await sb.from('empresas').select('id').eq('slug', (await params).slug).maybeSingle();
  if (!emp) return erro('Empresa não encontrada.', 404);
  const colecao = req.nextUrl.searchParams.get('colecao') ?? '', id = req.nextUrl.searchParams.get('id') ?? '';
  if (!colecao || !id) return erro('Registro inválido.');
  const { data, error } = await sb.from('registros_historico').select('quem_nome, acao, alteracoes, inicio, fim')
    .eq('empresa_id', emp.id).eq('colecao', colecao).eq('registro_id', id).order('fim', { ascending: false }).limit(100);
  if (error) return erro(mensagemErro(error), 403);
  return NextResponse.json({ historico: data ?? [] }, { headers: { 'cache-control': 'no-store' } });
}
