import { expect, test } from '@playwright/test';
import { MARKET_SETTINGS, mockCheckoutBackend, seedCheckout } from './helpers/mockCheckout';

const email = 'returns@usemewithstyle.shop';
for (const [market, lang, width] of [['AO', 'pt', 375], ['PT', 'en', 1280], ['PT', 'pt', 768], ['AO', 'en', 390]] as const) {
  test(`returns contacts on the ${market} storefront in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seedCheckout(page, { market, lang });
    await page.route('**/api/**', route => route.fulfill({ json: { docs: [] } }));
    await mockCheckoutBackend(page);
    if (lang === 'pt') {
      const policy = `Para pedir uma troca, envie um email para ${email}.`;
      await page.route('**/api/globals/market-settings', route => route.fulfill({
        json: { ...MARKET_SETTINGS, angolaReturnsPolicyTextPT: policy, portugalReturnsPolicyTextPT: policy },
      }));
      await page.route('**/api/globals/storefront-content', route => route.fulfill({
        json: { faqEntries: [{
          questionPT: 'Posso trocar a minha peça?', questionEN: 'Can I exchange my item?',
          answerPT: 'Consulte a política de Angola.', answerPTPT: 'Consulte a política de Portugal.',
          linkPath: '/ajuda#devolucoes', linkLabelPT: 'Consultar a política',
        }] },
      }));
    }
    const orderNumber = `${market}-123456`;
    await page.route('**/api/order-lookup', route => route.fulfill({
      json: { order: { orderNumber, status: 'delivered', total: 50, currency: market === 'AO' ? 'Kz' : 'EUR', customerName: 'Preview', customerEmail: 'shopper@example.com', items: [{ id: '0', productName: 'Dress', qty: 1, unitPrice: 50 }] } },
    }));
    const mail = page.locator(`a[href="mailto:${email}"]`);
    await page.goto('/ajuda#devolucoes');
    await expect(page.locator('#devolucoes').locator(mail)).toBeVisible();
    await expect(page.locator('footer').locator(mail)).toBeVisible();
    await page.goto('/perguntas-frequentes');
    const question = page.locator('details').filter({ hasText: lang === 'pt' ? 'Posso trocar a minha peça?' : 'Can I exchange or return an item?' });
    await question.locator('summary').click();
    await expect(question.locator(mail)).toBeVisible();
    await expect(question).toContainText(lang === 'pt' ? 'número da encomenda' : 'order number');
    if (lang === 'pt') await expect(question).toContainText(market === 'AO' ? 'política de Angola' : 'política de Portugal');
    await expect(question.locator('a[href="/ajuda#devolucoes"]')).toBeVisible();
    await page.goto('/produto/test-dress');
    await page.locator('button[aria-controls="product-returns-details"]').click();
    await expect(page.locator('#product-returns-details').locator(mail)).toBeVisible();
    await page.goto('/conta');
    await page.getByLabel(lang === 'pt' ? 'Número da encomenda' : 'Order number', { exact: false }).fill('123456');
    await page.locator('input[type="email"]').fill('shopper@example.com');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText('Dress', { exact: true })).toBeVisible();
    const form = page.locator('form').last();
    await form.locator('select').selectOption('0');
    await form.locator('textarea').fill('Wrong size');
    let submitted: Record<string, unknown> | undefined;
    await page.route('**/api/contact', async route => {
      submitted = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true } });
    });
    await form.locator('button').last().click();
    await expect(form.getByRole('status')).toBeVisible();
    expect(submitted).toMatchObject({ topic: 'returns', orderNumber, article: '0', email: 'shopper@example.com', message: 'Wrong size' });
    await page.goto('/ajuda');
    const help = page.locator('form');
    const topic = help.locator('select').first();
    await topic.selectOption('legal');
    await expect(help.getByText('legal@usemewithstyle.shop', { exact: false }).first()).toBeVisible();
    await expect(help.getByLabel(lang === 'pt' ? 'Número da encomenda' : 'Order number', { exact: false })).toHaveCount(0);
    await topic.selectOption('returns');
    await expect(help.getByRole('button', { name: lang === 'pt' ? 'Consultar artigos da encomenda' : 'Find order items' })).toBeVisible();
    await help.getByLabel('Email', { exact: true }).fill('shopper@example.com');
    await help.getByLabel(lang === 'pt' ? 'Número da encomenda' : 'Order number', { exact: true }).fill('123456');
    let lookedUp: Record<string, unknown> | undefined;
    await page.route('**/api/order-lookup', async route => {
      lookedUp = route.request().postDataJSON();
      await route.fulfill({ json: { order: { orderNumber, customerName: 'Shopper', items: [{ id: '0', productName: 'Dress', qty: 1, unitPrice: 50 }] } } });
    });
    await help.getByRole('button', { name: lang === 'pt' ? 'Consultar artigos da encomenda' : 'Find order items' }).click();
    await expect(help.getByRole('alert')).toContainText('AO-123456');
    expect(lookedUp).toBeUndefined();
    await help.getByLabel(lang === 'pt' ? 'Número da encomenda' : 'Order number', { exact: true }).fill(orderNumber);
    await help.getByRole('button', { name: lang === 'pt' ? 'Consultar artigos da encomenda' : 'Find order items' }).click();
    await expect(help.getByRole('option', { name: 'Dress × 1' })).toHaveCount(1);
    expect(lookedUp).toEqual({ orderNumber, email: 'shopper@example.com' });

  });
}
