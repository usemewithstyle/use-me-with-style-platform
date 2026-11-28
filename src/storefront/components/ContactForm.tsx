import { useState, type FormEvent } from 'react';
import { lookupOrder, submitContactMessage, type PublicOrderStatus } from '../../lib/api';
import { useApp } from '../../state/AppContext';
import { C, F } from '../../theme';

export function ContactForm({ order, email: initialEmail = '', returnsOnly = false, orderNumber = '' }: {
  order?: PublicOrderStatus; email?: string; returnsOnly?: boolean; orderNumber?: string;
}) {
  const { lang, market } = useApp();
  const pt = lang === 'pt';
  const [topic, setTopic] = useState<'support' | 'returns' | 'legal'>(returnsOnly ? 'returns' : 'support');
  const [name, setName] = useState(order?.customerName ?? '');
  const [email, setEmail] = useState(initialEmail || order?.customerEmail || '');
  const [number, setNumber] = useState(order?.orderNumber ?? orderNumber);
  const [foundOrder, setFoundOrder] = useState<PublicOrderStatus | null>(order ?? null);
  const [article, setArticle] = useState('');
  const [message, setMessage] = useState('');
  const [lookupError, setLookupError] = useState<'not-found' | 'unavailable' | 'empty' | 'reference' | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'sending' | 'sent' | 'error'>('idle');
  const labels = { support: pt ? 'Apoio' : 'Support', returns: pt ? 'Trocas e devoluções' : 'Returns & exchanges', legal: pt ? 'Legal e privacidade' : 'Legal and privacy' };
  const field = { padding: 12, border: `1px solid ${C.fieldBorder}`, borderRadius: 6, background: C.paper, color: C.ink, font: 'inherit', width: '100%', boxSizing: 'border-box' as const };
  const loadOrder = async () => {
    setState('loading');
    setLookupError(null);
    const reference = number.trim().replace(/^#\s*/, '').replace(/\s/g, '').toUpperCase();
    if (!/^(AO|PT)-.+/.test(reference)) {
      setLookupError('reference');
      setState('idle');
      return;
    }
    const normalized = reference;
    try {
      const result = await lookupOrder(normalized, email.trim());
      setArticle('');
      setNumber(normalized);
      if (!result) {
        setFoundOrder(null);
        setLookupError('not-found');
      } else if (!result.items?.length) {
        setFoundOrder(null);
        setLookupError('empty');
      } else {
        setFoundOrder(result);
      }
      setState('idle');
    } catch { setLookupError('unavailable'); setState('idle'); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setState('sending');
    try {
      await submitContactMessage({
        topic, name: topic === 'returns' ? foundOrder?.customerName || '' : name.trim(), email: email.trim(),
        orderNumber: topic === 'legal' ? undefined : number.trim().replace(/^#/, ''),
        article: topic === 'returns' ? article : undefined, message: message.trim(), lang,
      });
      setState('sent'); setMessage('');
    } catch { setState('error'); }
  };
  const changeIdentity = () => { setLookupError(null); setFoundOrder(null); setArticle(''); setState('idle'); };
  return (
    <section style={{ marginTop: 24, textAlign: 'left', fontSize: 13, color: C.ink }}>
      <h2 style={{ fontFamily: F.display, fontSize: 18 }}>{returnsOnly ? labels.returns : (pt ? 'Contactar a equipa' : 'Contact our team')}</h2>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        {!returnsOnly && <label>{pt ? 'Assunto' : 'Topic'}<select style={field} value={topic} onChange={e => { setLookupError(null); setTopic(e.target.value as typeof topic); setState('idle'); }}>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>}
        <div>{pt ? 'Destinatário' : 'Recipient'} · {topic}@usemewithstyle.shop</div>
        {topic !== 'returns' && <label>{pt ? 'Nome' : 'Name'}<input style={field} required maxLength={200} value={name} onChange={e => setName(e.target.value)} /></label>}
        <label>Email<input style={field} type="email" required value={email} readOnly={Boolean(order) || state === 'loading'} onChange={e => { setEmail(e.target.value); changeIdentity(); }} /></label>
        {topic !== 'legal' && <label>{pt ? 'Número da encomenda' : 'Order number'}{topic === 'support' && (pt ? ' (opcional)' : ' (optional)')}<input style={field} required={topic === 'returns'} placeholder={`#${market}-123456`} readOnly={Boolean(order) || state === 'loading'} value={number} onChange={e => { setNumber(e.target.value); changeIdentity(); }} /></label>}
        {topic === 'returns' && <>
          <p style={{ margin: 0 }}>{pt ? 'Use o email indicado na compra e a referência completa da encomenda, incluindo AO- ou PT-.' : 'Use the email entered at checkout and the full order reference, including AO- or PT-.'}</p>
          {!foundOrder && <button type="button" style={field} disabled={state === 'loading' || !email || !number} onClick={loadOrder}>{state === 'loading' ? (pt ? 'A consultar…' : 'Finding items…') : (pt ? 'Consultar artigos da encomenda' : 'Find order items')}</button>}
          {foundOrder && <label>{pt ? 'Artigo' : 'Item'}<select style={field} required value={article} onChange={e => setArticle(e.target.value)}>
            <option value="">{pt ? 'Escolha o artigo' : 'Choose an item'}</option>
            {(foundOrder.items ?? []).map(item => <option key={item.id} value={item.id}>{[item.productName, item.size, item.color].filter(Boolean).join(' · ')} × {item.qty}</option>)}
          </select></label>}
        </>}
        <label>{topic === 'returns' ? (pt ? 'Motivo do pedido' : 'Reason for request') : (pt ? 'Mensagem' : 'Message')}<textarea style={field} required maxLength={5000} rows={4} value={message} onChange={e => setMessage(e.target.value)} /></label>
        <button disabled={state === 'sending' || (topic === 'returns' && (!foundOrder || !article))} style={{ ...field, background: C.ctaBg, color: C.onDarkGold, fontWeight: 800 }}>
          {state === 'sending' ? '…' : (pt ? 'Enviar mensagem' : 'Send message')}
        </button>
        {lookupError && <p role="alert">
          {lookupError === 'reference' && (pt ? 'Introduza a referência completa, por exemplo AO-123456 ou PT-123456.' : 'Enter the full reference, for example AO-123456 or PT-123456.')}
          {lookupError === 'not-found' && (pt ? 'Não encontrámos uma encomenda com essa referência e email. Confirme o email usado na compra e o número da encomenda.' : 'We could not find an order matching that reference and email. Check the email used at checkout and the order number.')}
          {lookupError === 'unavailable' && (pt ? 'Não foi possível consultar a encomenda agora. Tente novamente dentro de instantes.' : 'We could not load the order right now. Please try again shortly.')}
          {lookupError === 'empty' && (pt ? 'Esta encomenda não tem artigos disponíveis para selecionar. Contacte returns@usemewithstyle.shop e indique a referência.' : 'This order has no items available to select. Email returns@usemewithstyle.shop with the order reference.')}
        </p>}
        {state === 'sent' && <p role="status">{pt ? 'Mensagem enviada. Receberá uma confirmação por email.' : 'Message sent. You will receive an email acknowledgement.'}</p>}
        {state === 'error' && <p role="alert">{pt ? 'Verifique os dados e tente novamente, ou escreva diretamente para' : 'Check your details and try again, or email'} <a href={`mailto:${topic}@usemewithstyle.shop`}>{topic}@usemewithstyle.shop</a>.</p>}
      </form>
    </section>
  );
}
