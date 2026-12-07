import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/nav';
import { Marca } from '@/app/ui';
import { FormCodigo } from './Form';

export const metadata = { title: 'Verificação em duas etapas · DetailHub' };

export default async function Verificar({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const sp = await searchParams;
  const next = destinoSeguro(sp.next);
  const { sb, user } = await usuarioAtual();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || aal.currentLevel === 'aal2' || aal.nextLevel !== 'aal2') redirect(next);
  return (
    <main className="auth">
      <Marca />
      <h1>Verificação em duas etapas</h1>
      <p className="muted">Abra o aplicativo autenticador no seu celular e digite o código do DetailHub.</p>
      <FormCodigo next={next} erro={sp.erro} />
      <form action="/sair" method="post" style={{ textAlign: 'center' }}><button className="link">Sair e entrar com outra conta</button></form>
    </main>
  );
}
