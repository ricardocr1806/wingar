import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

// A empresa avisa que pagou a mensalidade. Quem confirma o recebimento é o dono da plataforma, no painel.
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ erro: 'Entre na sua conta.' }, { status: 401 });
  const { data: emp } = await sb.from('empresas').select('id').eq('slug', slug).maybeSingle();
  if (!emp) return NextResponse.json({ erro: 'Empresa não encontrada.' }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as { competencia?: string };
  const { error } = await sb.rpc('informar_mensalidade', { p_empresa: emp.id, p_competencia: String(b.competencia ?? '') });
  if (error) return NextResponse.json({ erro: error.code === '42501' ? 'Só o Financeiro informa o pagamento.' : 'Não foi possível registrar agora. Tente de novo.' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
