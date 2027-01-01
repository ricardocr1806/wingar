import { APRESENTACAO, MODULOS } from '@/generated/apresentacao';

// Módulos em teste: só as empresas listadas recebem (o script nem chega às outras).
const MODULOS_DA_EMPRESA: Record<string, string[]> = { 'ricardo-teste': ['inteligencia', 'performance', 'assistente', 'mensalidade'] };
export const temModulo = (slug: string, m: string) => (MODULOS_DA_EMPRESA[slug] || []).includes(m);

// Cada empresa abre o sistema com o próprio nome. A Wingard tem a versão dela (com o histórico);
// toda empresa nova usa a versão padrão, sem dados de ninguém.
const limpo = (t: string) => t.replace(/[^\p{L}\p{N} .&()\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);

// Aplica o tema escolhido (claro/escuro) antes de desenhar a tela, sem piscar.
const TEMA = `<script>try{var m=document.cookie.match(/(?:^|; )dh_tema=(light|dark)/);if(m)document.documentElement.setAttribute('data-theme',m[1])}catch(e){}</script>`;

export function paginaDaEmpresa(slug: string, nome: string): string {
  let h = pagina(slug, nome);
  const extras = (MODULOS_DA_EMPRESA[slug] || []).map((m) => MODULOS[m]).filter(Boolean);
  const fim = h.lastIndexOf('</body>');
  if (extras.length && fim > 0) h = h.slice(0, fim) + extras.map((js) => `<script>\n${js}\n</script>`).join('') + h.slice(fim);
  return h.startsWith('<!doctype html><html lang="pt-BR"><head>') ? h.replace('<head>', '<head>' + TEMA) : h;
}

function pagina(slug: string, nome: string): string {
  if (APRESENTACAO[slug]) return APRESENTACAO[slug];
  const n = limpo(nome) || limpo(slug.replace(/-/g, ' ')) || 'Empresa';
  return APRESENTACAO._padrao
    .split('__DH_EMPRESA_M__').join(n.toLocaleUpperCase('pt-BR'))
    .split('__DH_EMPRESA__').join(n)
    .split('__DH_SLUG__').join(slug.replace(/[^a-z0-9-]/g, ''));
}

export const temSistema = (slug: string) => !!(APRESENTACAO[slug] || APRESENTACAO._padrao);
