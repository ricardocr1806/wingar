import 'server-only';
import { create as criarQR } from 'qrcode/lib/core/qrcode';

// Mensalidade da plataforma: decide qual mês mostrar no aviso, monta o Pix (copia e cola) com o valor certo
// e desenha o QR Code em SVG. O aviso aparece a partir de 3 dias antes do vencimento e some quando a empresa
// informa que pagou (ou quando o dono confirma o recebimento).
export type Mensalidade = { ativa: boolean; valor: number; dia: number; inicio: string };
export type Pagamento = { competencia: string; informado_em: string | null; confirmado_em: string | null; informado_nome?: string | null };
export type Pix = { chave: string; nome: string; cidade: string };

export const AVISAR_DIAS_ANTES = 3;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeMes = (c: string) => `${MESES[Number(c.slice(5, 7)) - 1]}/${c.slice(0, 4)}`;
export const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const proximo = (c: string) => { const a = Number(c.slice(0, 4)), m = Number(c.slice(5, 7)); return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`; };
export const vencimento = (c: string, dia: number) => `${c}-${String(dia).padStart(2, '0')}`;
export const diasAte = (d: string, hoje: string) => Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(hoje + 'T12:00:00Z')) / 864e5);

// Primeiro mês ainda não pago (nem informado) cujo vencimento já está a 3 dias ou menos (ou passou).
export function mesEmAberto(m: Mensalidade, pags: Pagamento[], hoje = hojeSP()) {
  if (!m.ativa || !(m.valor > 0)) return null;
  const pago = new Map(pags.map((p) => [p.competencia, p]));
  for (let c = m.inicio, n = 0; c <= hoje.slice(0, 7) && n < 240; c = proximo(c), n++) {
    const p = pago.get(c);
    if (p && (p.informado_em || p.confirmado_em)) continue;
    const venc = vencimento(c, m.dia), dias = diasAte(venc, hoje);
    return dias <= AVISAR_DIAS_ANTES ? { competencia: c, venc, dias } : null;
  }
  return null;
}

// Situação de um mês para o painel do dono.
export function situacao(m: Mensalidade, p: Pagamento | undefined, c: string, hoje = hojeSP()) {
  if (p?.confirmado_em) return { k: 'ok', t: 'Recebido' };
  if (p?.informado_em) return { k: 'info', t: 'Informou que pagou' };
  if (!m.ativa) return { k: 'neu', t: 'Sem cobrança' };
  const d = diasAte(vencimento(c, m.dia), hoje);
  if (d < 0) return { k: 'bad', t: `Vencida há ${-d} dia${d === -1 ? '' : 's'}` };
  if (d === 0) return { k: 'warn', t: 'Vence hoje' };
  return { k: d <= AVISAR_DIAS_ANTES ? 'warn' : 'neu', t: `Vence em ${d} dia${d === 1 ? '' : 's'}` };
}

// ---------- Pix copia e cola (padrão BR Code do Banco Central) ----------
const campo = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;
const semAcento = (t: string, max: number) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .\-]/g, '').trim().slice(0, max);
function crc16(t: string) {
  let c = 0xffff;
  for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
export function chaveLimpa(chave: string) {
  const k = chave.trim();
  if (/@/.test(k)) return k.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)) return k.toLowerCase();
  if (/^\+/.test(k)) return '+' + k.replace(/\D/g, '');
  return k.replace(/[^\dA-Za-z]/g, '');
}
export function pixCopiaECola(pix: Pix, valor: number, txid = '***') {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chaveLimpa(pix.chave));
  const corpo = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986') + (valor > 0 ? campo('54', valor.toFixed(2)) : '')
    + campo('58', 'BR') + campo('59', semAcento(pix.nome, 25) || 'RECEBEDOR') + campo('60', semAcento(pix.cidade, 15) || 'BRASIL')
    + campo('62', campo('05', txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
  return corpo + crc16(corpo);
}

export function qrSvg(texto: string) {
  const { size: n, data } = criarQR(texto, { errorCorrectionLevel: 'M' }).modules, m = 4;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[y * n + x]) d += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="QR Code do Pix"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
