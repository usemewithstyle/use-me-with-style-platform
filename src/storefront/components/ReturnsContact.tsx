import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../state/AppContext';
import { RETURNS_EMAIL, RETURNS_POLICY_PATH, returnsContactLabel, returnsMailto } from '../../lib/returnsContact';
import { t } from '../../theme';

export function ReturnsEmailText({ text }: { text: string }) {
  return text.split(RETURNS_EMAIL).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <a href={`mailto:${RETURNS_EMAIL}`} style={{ color: 'inherit' }}>{RETURNS_EMAIL}</a>}
      {part}
    </Fragment>
  ));
}

export function ReturnsContact({ orderNumber }: { orderNumber?: string }) {
  const { market, lang } = useApp();
  const orderMarket = orderNumber?.split('-')[0];
  const policyMarket = orderMarket === 'AO' || orderMarket === 'PT' ? orderMarket : market;
  const policyPath = policyMarket === market ? RETURNS_POLICY_PATH : `https://${policyMarket.toLowerCase()}.usemewithstyle.shop${RETURNS_POLICY_PATH}`;
  return (
    <p style={{ fontSize: 13, lineHeight: 1.6, margin: '12px 0', overflowWrap: 'anywhere' }}>
      {returnsContactLabel(policyMarket, lang)}: <a href={returnsMailto(policyMarket, lang, orderNumber)} style={{ color: 'inherit' }}>{RETURNS_EMAIL}</a>.{' '}
      {orderNumber && (lang === 'pt' ? 'Indique o artigo e descreva o motivo do pedido. ' : 'Tell us which item and briefly describe the issue. ')}
      <Link to={policyPath} style={{ color: 'inherit' }}>{t('returnsPolicyHeading', lang)}</Link>
    </p>
  );
}
