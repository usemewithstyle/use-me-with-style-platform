import { ContactForm } from '../components/ContactForm';
import { withReturnsEmail } from '../../lib/returnsContact';
import { ReturnsEmailText } from '../components/ReturnsContact';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Mail, Search } from 'lucide-react';
import { C, F, t, pickBilingual } from '../../theme';
import { useApp } from '../../state/AppContext';
import { fetchMarketSettings, type MarketSettings } from '../../lib/api';

// Minimal Phase 1 placeholder -- the Figma inventory names "Help" as a
// bottom-nav destination but doesn't design its content in the high-fidelity
// screens fetched so far. Email is the official support channel; telephone
// details are collected only so the team can escalate outbound when needed.
//
// Business hours, shipping & delivery, and returns & exchanges policy (JOS-64,
// added 2026-07-23/24): pulled from MarketSettings rather than hardcoded, all
// bilingual PT/EN -- PT is client-provided copy, EN is our translation of it.
// Each section picks the field matching the storefront's language toggle,
// falling back to whichever language is actually filled in (e.g. if an EN
// field is still empty in the admin) rather than showing nothing. (See
// pickBilingual in theme/i18n.ts -- extracted there 2026-07-24 once the
// Privacy Policy / Terms pages needed the same logic.)

// Collapsed-by-default accordion (added 2026-07-24 per feedback -- these
// three policy blocks were previously always-expanded static text, which
// made the page long). Each section toggles independently rather than
// closing its siblings, since there's no strong reason a customer reading
// the shipping info would want the returns policy to snap shut.
function AccordionSection({
  id,
  heading,
  text,
  loading,
  open,
  onToggle,
}: {
  id?: string;
  heading: string;
  text: string | null;
  loading: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  if (!loading && !text) return null;
  return (
    <div id={id} style={{ marginTop: 12, borderTop: `1px solid ${C.rule}`, scrollMarginTop: 96 }}>
      <button
        className="ump-disclosure-button"
        type="button"
        onClick={onToggle}
        disabled={loading}
        aria-expanded={open}
        style={{
          padding: '16px 4px',
          background: 'none',
          border: 'none',
          cursor: loading ? 'default' : 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{ fontFamily: F.display, fontSize: 15, color: C.ink, fontWeight: 800 }}>{heading}</span>
        {!loading && (
          <ChevronDown
            className="ump-disclosure-icon"
            size={18}
            color={C.inkSoft}
            style={{ transform: open ? 'rotate(180deg)' : 'none' }}
          />
        )}
      </button>
      {open && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 20, textAlign: 'left' }}>
          {(text ?? '').split(/\n{2,}/).map((paragraph, i) => (
            <p key={i} style={{ fontSize: 12.5, color: C.inkSoft, lineHeight: 1.65, margin: 0 }}>
              <ReturnsEmailText text={paragraph} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function Help() {
  const { lang, market } = useApp();
  const location = useLocation();
  const [settings, setSettings] = useState<MarketSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(location.hash === '#devolucoes' ? ['returns'] : []));
  useEffect(() => {
    if (location.hash !== '#devolucoes') return;
    // A same-page footer/FAQ link can update only the hash without remounting
    // Help, so make the linked policy visible as well as scrolling to it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenSections((current) => current.has('returns') ? current : new Set([...current, 'returns']));
  }, [location.hash]);
  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  useEffect(() => {
    let cancelled = false;
    fetchMarketSettings()
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {
        if (!cancelled) setSettings(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hoursText = pickBilingual(settings?.businessHoursTextPT, settings?.businessHoursTextEN, lang);

  const marketShippingText =
    market === 'AO'
      ? pickBilingual(settings?.angolaShippingTextPT, settings?.angolaShippingTextEN, lang)
      : pickBilingual(settings?.portugalShippingTextPT, settings?.portugalShippingTextEN, lang);
  const internationalShippingText = pickBilingual(settings?.internationalShippingTextPT, settings?.internationalShippingTextEN, lang);
  const shippingText = [marketShippingText, internationalShippingText].filter(Boolean).join('\n\n') || null;

  const returnsText =
    market === 'AO'
      ? pickBilingual(settings?.angolaReturnsPolicyTextPT, settings?.angolaReturnsPolicyTextEN, lang)
      : pickBilingual(settings?.portugalReturnsPolicyTextPT, settings?.portugalReturnsPolicyTextEN, lang);

  return (
    <div className="ump-form-width" style={{ padding: '40px 20px', textAlign: 'center' }}>
      <header className="ump-page-header">
        <h1 style={{ fontFamily: F.display, fontSize: 28, color: C.ink, fontWeight: 800, margin: '0 0 10px' }}>{t('needAHand', lang)}</h1>
        <div style={{ fontSize: 14, color: C.inkSoft, lineHeight: 1.65 }}>{t('helpBody', lang)}</div>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, textAlign: 'left' }}>
        <Link to="/conta" style={{ padding: 16, border: `1px solid ${C.fieldBorder}`, borderRadius: 8, background: C.paper, color: C.ink, textDecoration: 'none' }}>
          <Search size={18} color={C.goldDeep} />
          <div style={{ marginTop: 10, fontFamily: F.display, fontWeight: 800 }}>{t('orderHelpHeading', lang)}</div>
          <div style={{ marginTop: 5, fontSize: 11.5, lineHeight: 1.55, color: C.inkSoft }}>{t('orderHelpBody', lang)}</div>
        </Link>
        <a href="mailto:support@usemewithstyle.shop?subject=Order%20support%20%E2%80%94%20%5Border%20number%5D" style={{ padding: 16, border: `1px solid ${C.fieldBorder}`, borderRadius: 8, background: C.paper, color: C.ink, textDecoration: 'none' }}>
          <Mail size={18} color={C.goldDeep} />
          <div style={{ marginTop: 10, fontFamily: F.display, fontWeight: 800 }}>{t('supportEmailAction', lang)}</div>
          <div style={{ marginTop: 5, fontSize: 11.5, lineHeight: 1.55, color: C.inkSoft }}>support@usemewithstyle.shop</div>
        </a>
      </div>
      <div style={{ marginTop: 12, padding: 14, background: C.subtleBg, border: `1px solid ${C.surfaceBorder}`, borderRadius: 8, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.6 }}>
        {t('supportEmailGuidance', lang)}
      </div>

      <div style={{ marginTop: 20 }}>
        <AccordionSection
          heading={t('paymentHelpHeading', lang)}
          text={t('paymentHelpBody', lang)}
          loading={false}
          open={openSections.has('payment')}
          onToggle={() => toggleSection('payment')}
        />
        <AccordionSection
          heading={t('businessHoursHeading', lang)}
          text={hoursText}
          loading={loading}
          open={openSections.has('hours')}
          onToggle={() => toggleSection('hours')}
        />
        <AccordionSection
          heading={t('shippingHeading', lang)}
          text={shippingText}
          loading={loading}
          open={openSections.has('shipping')}
          onToggle={() => toggleSection('shipping')}
        />
        <AccordionSection
          id="devolucoes"
          heading={t('returnsPolicyHeading', lang)}
          text={returnsText ? withReturnsEmail(returnsText, lang) : t('returnsPolicyUnavailable', lang)}
          loading={loading}
          open={openSections.has('returns')}
          onToggle={() => toggleSection('returns')}
        />
      </div>
      <ContactForm />
    </div>
  );
}
