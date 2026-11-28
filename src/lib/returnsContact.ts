import type { Lang } from '../theme';
import type { Market } from '../state/AppContext';

export const RETURNS_EMAIL = 'returns@usemewithstyle.shop';
export const RETURNS_POLICY_PATH = '/ajuda#devolucoes';

export function returnsContactLabel(market: Market, lang: Lang): string {
  if (market === 'AO') return lang === 'pt' ? 'Trocas' : 'Exchanges';
  return lang === 'pt' ? 'Trocas e devoluções' : 'Returns & exchanges';
}

export function returnsMailto(market: Market, lang: Lang, orderNumber?: string): string {
  const address = `mailto:${RETURNS_EMAIL}`;
  if (!orderNumber) return address;
  const subject = `${returnsContactLabel(market, lang)} — ${orderNumber}`;
  return `${address}?subject=${encodeURIComponent(subject)}`;
}

export function withReturnsEmail(text: string, lang: Lang): string {
  if (text.includes(RETURNS_EMAIL)) return text;
  const note = lang === 'pt'
    ? `Envie o pedido para ${RETURNS_EMAIL} e inclua o número da encomenda.`
    : `Email ${RETURNS_EMAIL} with your order number.`;
  return `${text} ${note}`;
}
