/* PepMAX checkout.
 *
 * Reads the unified cart ("pepmax-cart"), re-prices every line from the
 * published catalog (PRODUCTS in peptides/assets/catalog.js) so a stale or
 * edited localStorage price is never used, collects buyer details and the
 * research-use-only acknowledgments, then creates an order request.
 *
 * Payment is pluggable through PEPMAX_CHECKOUT_CONFIG.mode:
 * - "crypto": after the order is created the buyer pays a BTCPay Server
 *   invoice for the order total (pay-button form POST, no secret keys in the
 *   browser) and sends shipping details on WhatsApp.
 * - "order-request": the buyer sends the order on WhatsApp and PepMAX replies
 *   with an invoice. Used automatically while BTCPay is not configured.
 * The price posted to BTCPay comes from the browser, so always check that the
 * paid invoice amount matches the order total before shipping.
 */
const PEPMAX_CHECKOUT_CONFIG = Object.freeze({
  // "crypto" shows a BTCPay Server pay button on the confirmation screen once
  // btcpay.server and btcpay.storeId are filled in. Until then checkout falls
  // back to "order-request" (send the order on WhatsApp, pay by invoice).
  mode: 'crypto',
  btcpay: Object.freeze({
    server: '',   // e.g. 'https://pay.pepmax.us' (your BTCPay Server URL, no trailing slash)
    storeId: ''   // Store settings > General > Store ID
  }),
  whatsapp: '14077519801',
  minimumAge: 21,
  currency: 'USD'
});
const cryptoEnabled = () => PEPMAX_CHECKOUT_CONFIG.mode === 'crypto' && /^https:\/\//.test(PEPMAX_CHECKOUT_CONFIG.btcpay.server) && !!PEPMAX_CHECKOUT_CONFIG.btcpay.storeId;

const CHECKOUT_COPY = {
  en: {
    ruoTag: 'Research use only', eyebrow: 'Checkout', title: 'Review your order', ruoBar: 'FOR LABORATORY RESEARCH USE ONLY · NOT FOR HUMAN OR VETERINARY USE',
    empty: 'Your cart is empty.', backToShop: 'Back to the shop', item: 'Item', qty: 'Quantity', remove: 'Remove',
    decrease: 'Decrease quantity', increase: 'Increase quantity', unavailable: 'No longer in the catalog and was removed from this order.',
    summary: 'Order summary', subtotal: 'Subtotal', shipping: 'Shipping', shippingNote: 'Quoted with your invoice',
    total: 'Total (before shipping)', perVial: 'per vial',
    buyer: 'Buyer details', name: 'Full name', email: 'Email', phone: 'Phone / WhatsApp', org: 'Institution or company (optional)',
    address: 'Street address', city: 'City', region: 'State / province', postal: 'Postal code', country: 'Country', notes: 'Order notes (optional)',
    ackTitle: 'Research-use acknowledgment',
    ackAge: 'I am at least 21 years old.',
    ackRuo: 'I understand these products are sold strictly for in-vitro laboratory research. They are not drugs, food, cosmetics or supplements, and are not for human or veterinary use or consumption of any kind.',
    ackQualified: 'I am purchasing on behalf of, or as, a qualified researcher, and I accept full responsibility for safe handling, storage and lawful use in my jurisdiction.',
    ackTerms: 'I have read and accept the {terms} and the {policies}.',
    terms: 'Terms of Sale', policies: 'Purchase & Return Policy',
    payTitle: 'Payment', payCrypto: 'Pay with cryptocurrency through our secure BTCPay checkout after you place the order. Shipping is invoiced separately.', payCryptoBtn: 'Pay {total} with crypto', step1: 'Step 1 · Pay', step2: 'Step 2 · Send shipping details', cryptoNext: 'Pay the order total with crypto, then send the order on WhatsApp so we have your shipping details. We ship after the payment confirms on-chain.', paidBack: 'Payment submitted for order {id}. We will confirm on WhatsApp once it settles.', payNote: 'Submitting creates an order request. PepMAX confirms availability and sends you an invoice with payment instructions. Nothing is charged now.',
    submit: 'Place order request', required: 'Please complete the highlighted fields and acknowledgments.',
    doneEyebrow: 'Order request created', doneTitle: 'Thank you. Your order number is', doneNext: 'To finish, send this order to PepMAX on WhatsApp. We will confirm availability and reply with your invoice and payment instructions.',
    sendWhatsapp: 'Send order on WhatsApp', copy: 'Copy order details', copied: 'Copied', keepShopping: 'Continue shopping',
    msgHeader: 'PepMAX order request', msgBuyer: 'Buyer', msgShip: 'Ship to', msgAck: 'Buyer confirmed: 21+, research use only (not for human or veterinary use), accepts Terms of Sale and Purchase & Return Policy.',
    shopHref: '../shop/'
  },
  pt: {
    ruoTag: 'Somente pesquisa', eyebrow: 'Finalizar pedido', title: 'Revise seu pedido', ruoBar: 'SOMENTE PARA PESQUISA LABORATORIAL · NÃO DESTINADO A USO HUMANO OU VETERINÁRIO',
    empty: 'Seu carrinho está vazio.', backToShop: 'Voltar ao Shop', item: 'Item', qty: 'Quantidade', remove: 'Remover',
    decrease: 'Diminuir quantidade', increase: 'Aumentar quantidade', unavailable: 'Não está mais no catálogo e foi removido deste pedido.',
    summary: 'Resumo do pedido', subtotal: 'Subtotal', shipping: 'Frete', shippingNote: 'Cotado na fatura',
    total: 'Total (sem frete)', perVial: 'por vial',
    buyer: 'Dados do comprador', name: 'Nome completo', email: 'E-mail', phone: 'Telefone / WhatsApp', org: 'Instituição ou empresa (opcional)',
    address: 'Endereço', city: 'Cidade', region: 'Estado / província', postal: 'CEP / código postal', country: 'País', notes: 'Observações (opcional)',
    ackTitle: 'Declaração de uso em pesquisa',
    ackAge: 'Tenho 21 anos ou mais.',
    ackRuo: 'Entendo que estes produtos são vendidos exclusivamente para pesquisa laboratorial in vitro. Não são medicamentos, alimentos, cosméticos ou suplementos e não se destinam a uso ou consumo humano ou veterinário de qualquer tipo.',
    ackQualified: 'Compro como pesquisador qualificado, ou em nome de um, e assumo total responsabilidade pelo manuseio seguro, armazenamento e uso lícito na minha jurisdição.',
    ackTerms: 'Li e aceito os {terms} e a {policies}.',
    terms: 'Termos de Venda', policies: 'Política de compra e devolução',
    payTitle: 'Pagamento', payCrypto: 'Pague com criptomoeda pelo checkout seguro BTCPay depois de criar o pedido. O frete é cobrado à parte.', payCryptoBtn: 'Pagar {total} com cripto', step1: 'Passo 1 · Pagar', step2: 'Passo 2 · Enviar dados de entrega', cryptoNext: 'Pague o total do pedido com cripto e envie o pedido pelo WhatsApp com seus dados de entrega. Enviamos após a confirmação do pagamento na rede.', paidBack: 'Pagamento enviado para o pedido {id}. Confirmaremos pelo WhatsApp após a liquidação.', payNote: 'Ao enviar, você cria uma solicitação de pedido. A PepMAX confirma a disponibilidade e envia uma fatura com as instruções de pagamento. Nada é cobrado agora.',
    submit: 'Enviar solicitação de pedido', required: 'Preencha os campos destacados e as declarações.',
    doneEyebrow: 'Solicitação criada', doneTitle: 'Obrigado. O número do seu pedido é', doneNext: 'Para concluir, envie este pedido à PepMAX pelo WhatsApp. Confirmaremos a disponibilidade e responderemos com a fatura e as instruções de pagamento.',
    sendWhatsapp: 'Enviar pedido pelo WhatsApp', copy: 'Copiar detalhes do pedido', copied: 'Copiado', keepShopping: 'Continuar comprando',
    msgHeader: 'Solicitação de pedido PepMAX', msgBuyer: 'Comprador', msgShip: 'Entrega', msgAck: 'Comprador confirmou: 21+, uso exclusivo em pesquisa (não destinado a uso humano ou veterinário), aceita os Termos de Venda e a Política de compra e devolução.',
    shopHref: '../shop/'
  },
  es: {
    ruoTag: 'Solo investigación', eyebrow: 'Finalizar pedido', title: 'Revisa tu pedido', ruoBar: 'SOLO PARA INVESTIGACIÓN DE LABORATORIO · NO APTO PARA USO HUMANO O VETERINARIO',
    empty: 'Tu carrito está vacío.', backToShop: 'Volver a la tienda', item: 'Artículo', qty: 'Cantidad', remove: 'Eliminar',
    decrease: 'Disminuir cantidad', increase: 'Aumentar cantidad', unavailable: 'Ya no está en el catálogo y se eliminó de este pedido.',
    summary: 'Resumen del pedido', subtotal: 'Subtotal', shipping: 'Envío', shippingNote: 'Se cotiza en la factura',
    total: 'Total (sin envío)', perVial: 'por vial',
    buyer: 'Datos del comprador', name: 'Nombre completo', email: 'Correo electrónico', phone: 'Teléfono / WhatsApp', org: 'Institución o empresa (opcional)',
    address: 'Dirección', city: 'Ciudad', region: 'Estado / provincia', postal: 'Código postal', country: 'País', notes: 'Notas del pedido (opcional)',
    ackTitle: 'Declaración de uso en investigación',
    ackAge: 'Tengo al menos 21 años.',
    ackRuo: 'Entiendo que estos productos se venden exclusivamente para investigación de laboratorio in vitro. No son medicamentos, alimentos, cosméticos ni suplementos, y no están destinados a uso o consumo humano o veterinario de ningún tipo.',
    ackQualified: 'Compro como investigador calificado, o en nombre de uno, y asumo toda la responsabilidad por la manipulación segura, el almacenamiento y el uso lícito en mi jurisdicción.',
    ackTerms: 'He leído y acepto los {terms} y la {policies}.',
    terms: 'Términos de Venta', policies: 'Política de compra y devolución',
    payTitle: 'Pago', payCrypto: 'Paga con criptomonedas en nuestro checkout seguro de BTCPay después de crear el pedido. El envío se factura aparte.', payCryptoBtn: 'Pagar {total} con cripto', step1: 'Paso 1 · Pagar', step2: 'Paso 2 · Enviar datos de envío', cryptoNext: 'Paga el total del pedido con cripto y envía el pedido por WhatsApp con tus datos de envío. Enviamos cuando el pago se confirma en la red.', paidBack: 'Pago enviado para el pedido {id}. Confirmaremos por WhatsApp cuando se liquide.', payNote: 'Al enviar se crea una solicitud de pedido. PepMAX confirma la disponibilidad y te envía una factura con las instrucciones de pago. No se cobra nada ahora.',
    submit: 'Enviar solicitud de pedido', required: 'Completa los campos resaltados y las declaraciones.',
    doneEyebrow: 'Solicitud creada', doneTitle: 'Gracias. Tu número de pedido es', doneNext: 'Para terminar, envía este pedido a PepMAX por WhatsApp. Confirmaremos la disponibilidad y responderemos con la factura y las instrucciones de pago.',
    sendWhatsapp: 'Enviar pedido por WhatsApp', copy: 'Copiar detalles del pedido', copied: 'Copiado', keepShopping: 'Seguir comprando',
    msgHeader: 'Solicitud de pedido PepMAX', msgBuyer: 'Comprador', msgShip: 'Enviar a', msgAck: 'El comprador confirmó: 21+, solo para investigación (no apto para uso humano o veterinario), acepta los Términos de Venta y la Política de compra y devolución.',
    shopHref: '../shop/'
  }
};

const CART_KEY = 'pepmax-cart';
const ORDERS_KEY = 'pepmax-orders';

function checkoutLocale() {
  const lang = document.documentElement.lang;
  return lang === 'pt-BR' ? 'pt' : lang === 'es' ? 'es' : 'en';
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const usd = n => `$${Number(n).toFixed(2)}`;
const rootPath = () => document.body.dataset.root || '../';

function readCart() {
  if (typeof readUnifiedCart === 'function') return readUnifiedCart();
  try { const v = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function writeCart(lines) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
  document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = lines.reduce((a, b) => a + b.qty, 0); });
}

/* Re-price each cart line from the catalog. Lines whose product or
 * presentation no longer exists are dropped and reported. */
function pricedCart() {
  const lines = [], dropped = [];
  for (const raw of readCart()) {
    const qty = Math.max(0, Math.floor(Number(raw.qty)) || 0);
    if (!qty) continue;
    const product = (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []).find(p => p.slug === raw.slug);
    const item = product && (product.items.find(x => String(x[0]) === String(raw.sku) && x[1] === raw.presentation)
      || product.items.find(x => x[1] === raw.presentation));
    if (!product || !item) { dropped.push(raw.name || raw.slug); continue; }
    lines.push({ key: `${product.slug}|${item[0]}|${item[1]}`, slug: product.slug, name: product.name, sku: item[0], presentation: item[1], price: Number(item[2]), qty });
  }
  // Merge duplicates that re-pricing may have collapsed onto the same key.
  const merged = [];
  for (const l of lines) { const f = merged.find(x => x.key === l.key); if (f) f.qty += l.qty; else merged.push(l); }
  return { lines: merged, dropped };
}

function orderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = (crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint8Array(3))) : [0, 0, 0].map(() => Math.floor(Math.random() * 256)))
    .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `PMX-${ymd}-${rand}`;
}

function orderMessage(order, c) {
  const items = order.lines.map(l => `• ${l.name} ${l.presentation}${l.sku && l.sku !== '—' ? ` (SKU ${l.sku})` : ''} × ${l.qty} = ${usd(l.qty * l.price)}`).join('\n');
  const b = order.buyer;
  return [
    `${c.msgHeader} ${order.id}`, '', items, '', `${c.subtotal}: ${usd(order.subtotal)} ${PEPMAX_CHECKOUT_CONFIG.currency}`, '',
    `${c.msgBuyer}: ${b.name}${b.org ? ` — ${b.org}` : ''}`, `${b.email} · ${b.phone}`,
    `${c.msgShip}: ${b.address}, ${b.city}, ${b.region} ${b.postal}, ${b.country}`,
    b.notes ? `\n${b.notes}` : '', '', c.msgAck
  ].filter((x, i, arr) => !(x === '' && arr[i - 1] === '')).join('\n');
}

function renderCheckout() {
  const c = CHECKOUT_COPY[checkoutLocale()];
  const root = document.querySelector('#checkout');
  const { lines, dropped } = pricedCart();
  writeCart(lines);
  if (!lines.length) {
    root.innerHTML = `<section class="co-empty"><p class="co-eyebrow">${c.eyebrow}</p><h1>${c.empty}</h1>${dropped.length ? `<p class="co-warn">${esc(dropped.join(', '))}: ${c.unavailable}</p>` : ''}<a class="co-btn" href="${c.shopHref}">${c.backToShop}</a></section>`;
    return;
  }
  const subtotal = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const productHref = slug => `${rootPath()}peptides/${slug}/`;
  const termsLink = `<a href="${rootPath()}terms/" target="_blank" rel="noopener">${c.terms}</a>`;
  const policiesLink = `<a href="${rootPath()}politicas/" target="_blank" rel="noopener">${c.policies}</a>`;
  const field = (name, label, attrs = '', full = false) => `<label class="co-field${full ? ' full' : ''}"><span>${label}</span><input name="${name}" ${attrs}></label>`;
  root.innerHTML = `
  <div class="co-head"><p class="co-eyebrow">${c.eyebrow}</p><h1>${c.title}</h1></div>
  ${dropped.length ? `<p class="co-warn">${esc(dropped.join(', '))}: ${c.unavailable}</p>` : ''}
  <form class="co-grid" id="checkoutForm" novalidate>
    <div class="co-main">
      <section class="co-card">
        <ul class="co-lines">${lines.map((l, i) => `
          <li class="co-line" data-line="${i}">
            <div class="co-line-info"><a href="${productHref(l.slug)}">${esc(l.name)}</a><small>${esc(l.presentation)}${l.sku && l.sku !== '—' ? ` · SKU ${esc(l.sku)}` : ''} · ${usd(l.price)} ${c.perVial}</small><small class="co-ruo-tag">${c.ruoTag}</small></div>
            <div class="co-stepper"><button type="button" data-dec="${i}" aria-label="${c.decrease}">−</button><input type="number" min="1" value="${l.qty}" data-qty="${i}" aria-label="${c.qty} ${esc(l.name)}"><button type="button" data-inc="${i}" aria-label="${c.increase}">+</button></div>
            <b class="co-line-total">${usd(l.qty * l.price)}</b>
            <button type="button" class="co-remove" data-remove="${i}">${c.remove}</button>
          </li>`).join('')}
        </ul>
      </section>
      <section class="co-card">
        <h2>${c.buyer}</h2>
        <div class="co-fields">
          ${field('name', c.name, 'required autocomplete="name"', true)}
          ${field('email', c.email, 'type="email" required autocomplete="email"')}
          ${field('phone', c.phone, 'type="tel" required autocomplete="tel"')}
          ${field('org', c.org, 'autocomplete="organization"', true)}
          ${field('address', c.address, 'required autocomplete="street-address"', true)}
          ${field('city', c.city, 'required autocomplete="address-level2"')}
          ${field('region', c.region, 'required autocomplete="address-level1"')}
          ${field('postal', c.postal, 'required autocomplete="postal-code"')}
          ${field('country', c.country, 'required autocomplete="country-name"')}
          <label class="co-field full"><span>${c.notes}</span><textarea name="notes" rows="3"></textarea></label>
        </div>
      </section>
      <section class="co-card co-ack">
        <h2>${c.ackTitle}</h2>
        <label><input type="checkbox" name="ackAge" required> <span>${c.ackAge}</span></label>
        <label><input type="checkbox" name="ackRuo" required> <span>${c.ackRuo}</span></label>
        <label><input type="checkbox" name="ackQualified" required> <span>${c.ackQualified}</span></label>
        <label><input type="checkbox" name="ackTerms" required> <span>${c.ackTerms.replace('{terms}', termsLink).replace('{policies}', policiesLink)}</span></label>
      </section>
    </div>
    <aside class="co-card co-summary">
      <h2>${c.summary}</h2>
      <div class="co-row"><span>${c.subtotal}</span><b>${usd(subtotal)}</b></div>
      <div class="co-row"><span>${c.shipping}</span><span>${c.shippingNote}</span></div>
      <div class="co-row co-total"><span>${c.total}</span><b data-total>${usd(subtotal)}</b></div>
      <h3>${c.payTitle}</h3>
      <p class="co-note">${cryptoEnabled() ? c.payCrypto : c.payNote}</p>
      <p class="co-error" id="checkoutError" role="alert" hidden>${c.required}</p>
      <button class="co-btn" type="submit">${c.submit}</button>
      <p class="co-ruo">${c.ruoBar}</p>
    </aside>
  </form>`;

  const setQty = (i, q) => { const next = pricedCart().lines; next[i].qty = Math.max(1, Math.floor(q) || 1); writeCart(next); renderCheckout(); };
  root.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => setQty(+b.dataset.dec, lines[+b.dataset.dec].qty - 1));
  root.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => setQty(+b.dataset.inc, lines[+b.dataset.inc].qty + 1));
  root.querySelectorAll('[data-qty]').forEach(inp => inp.onchange = () => setQty(+inp.dataset.qty, Number(inp.value)));
  root.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => { const next = pricedCart().lines; next.splice(+b.dataset.remove, 1); writeCart(next); renderCheckout(); });
  root.querySelector('#checkoutForm').addEventListener('submit', e => { e.preventDefault(); submitOrder(e.target, c); });
}

function submitOrder(form, c) {
  let ok = true;
  form.querySelectorAll('input, textarea').forEach(el => {
    const valid = el.checkValidity() && (el.type === 'checkbox' || !el.required || el.value.trim() !== '');
    el.closest('label')?.classList.toggle('invalid', !valid);
    if (!valid) ok = false;
  });
  const err = form.querySelector('#checkoutError');
  err.hidden = ok;
  if (!ok) { form.querySelector('.invalid input, .invalid textarea')?.focus(); return; }

  const { lines } = pricedCart();
  if (!lines.length) { renderCheckout(); return; }
  const data = new FormData(form);
  const get = k => String(data.get(k) || '').trim();
  const now = new Date().toISOString();
  const order = {
    id: orderNumber(), createdAt: now, mode: PEPMAX_CHECKOUT_CONFIG.mode, locale: checkoutLocale(), currency: PEPMAX_CHECKOUT_CONFIG.currency,
    lines, subtotal: Number(lines.reduce((a, l) => a + l.qty * l.price, 0).toFixed(2)),
    buyer: { name: get('name'), email: get('email'), phone: get('phone'), org: get('org'), address: get('address'), city: get('city'), region: get('region'), postal: get('postal'), country: get('country'), notes: get('notes') },
    acknowledgments: { minimumAge: PEPMAX_CHECKOUT_CONFIG.minimumAge, age: true, researchUseOnly: true, qualifiedResearcher: true, termsAccepted: true, acceptedAt: now }
  };
  try {
    const prev = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    localStorage.setItem(ORDERS_KEY, JSON.stringify([...(Array.isArray(prev) ? prev : []), order].slice(-20)));
  } catch { /* storage full or disabled: the WhatsApp message still carries the order */ }
  writeCart([]);
  renderConfirmation(order, c);
}

function renderConfirmation(order, c) {
  const text = orderMessage(order, c);
  const wa = `https://wa.me/${PEPMAX_CHECKOUT_CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  const root = document.querySelector('#checkout');
  root.innerHTML = `<section class="co-done" data-order-id="${esc(order.id)}">
    <p class="co-eyebrow">${c.doneEyebrow}</p>
    <h1>${c.doneTitle} <span class="co-order-id">${esc(order.id)}</span></h1>
    ${cryptoEnabled() ? `<p>${c.cryptoNext}</p>
    <h2 class="co-step">${c.step1}</h2>${btcpayForm(order, c)}
    <h2 class="co-step">${c.step2}</h2>` : `<p>${c.doneNext}</p>`}
    <div class="co-actions"><a class="co-btn${cryptoEnabled() ? ' ghost' : ''}" id="sendWhatsapp" href="${wa}" target="_blank" rel="noopener">${c.sendWhatsapp}</a><button type="button" class="co-btn ghost" id="copyOrder">${c.copy}</button><a class="co-link" href="${c.shopHref}">${c.keepShopping}</a></div>
    <pre class="co-receipt">${esc(text)}</pre>
    <p class="co-ruo">${c.ruoBar}</p>
  </section>`;
  root.querySelector('#copyOrder').onclick = async e => { try { await navigator.clipboard.writeText(text); e.target.textContent = c.copied; } catch { /* clipboard blocked */ } };
  window.scrollTo({ top: 0 });
}

/* BTCPay Server pay-button form: POST {server}/api/v1/invoices creates an
 * invoice and redirects the buyer to BTCPay's hosted crypto checkout. */
function btcpayForm(order, c) {
  const cfg = PEPMAX_CHECKOUT_CONFIG.btcpay;
  const back = new URL(location.href); back.search = `?paid=${encodeURIComponent(order.id)}`; back.hash = '';
  const hidden = (n, v) => `<input type="hidden" name="${n}" value="${esc(v)}">`;
  return `<form class="co-actions" method="POST" action="${esc(cfg.server)}/api/v1/invoices" id="cryptoPay">
    ${hidden('storeId', cfg.storeId)}${hidden('price', order.subtotal.toFixed(2))}${hidden('currency', order.currency)}
    ${hidden('orderId', order.id)}${hidden('checkoutDesc', `PepMAX order ${order.id} (research use only)`)}${hidden('browserRedirect', back.toString())}
    <button class="co-btn" type="submit">${c.payCryptoBtn.replace('{total}', usd(order.subtotal))}</button></form>`;
}

function renderPaidReturn(c) {
  const id = new URLSearchParams(location.search).get('paid');
  if (!id || !/^PMX-\d{8}-[0-9A-F]{6}$/.test(id)) return false;
  document.querySelector('#checkout').innerHTML = `<section class="co-done"><p class="co-eyebrow">${c.doneEyebrow}</p><h1><span class="co-order-id">${esc(id)}</span></h1><p>${c.paidBack.replace('{id}', esc(id))}</p><div class="co-actions"><a class="co-link" href="${c.shopHref}">${c.keepShopping}</a></div><p class="co-ruo">${c.ruoBar}</p></section>`;
  return true;
}

document.addEventListener('DOMContentLoaded', () => { if (!renderPaidReturn(CHECKOUT_COPY[checkoutLocale()])) renderCheckout(); });
