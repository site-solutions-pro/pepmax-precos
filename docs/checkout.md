# PepMAX checkout

## Flow
1. Product pages, Shop and Catalog all write one cart (`localStorage["pepmax-cart"]`). The old product-page cart (`pepmax-cart-v1`) is merged automatically.
2. `/checkout/` (EN), `/pt/checkout/`, `/es/checkout/` re-price every line from `peptides/assets/catalog.js`, so a stale or edited browser price is never used.
3. The buyer enters contact/shipping details and must tick four research-use acknowledgments (21+, research use only / not for human or veterinary use, qualified researcher, Terms of Sale + Purchase & Return Policy).
4. An order number `PMX-YYYYMMDD-XXXXXX` is created. The buyer then:
   - pays the order total with crypto through BTCPay Server (when configured), and
   - sends the order (items, shipping details, acknowledgment) on WhatsApp.

## Turning on crypto payments (BTCPay Server)
Edit `PEPMAX_CHECKOUT_CONFIG.btcpay` at the top of `assets/checkout.js`:
```js
btcpay: { server: 'https://your-btcpay-host', storeId: 'YOUR_STORE_ID' }
```
In BTCPay: Store settings > General > copy the Store ID, and enable **Allow anyone to create invoice** (required for the pay-button form). Until both values are set, checkout falls back to an order request paid by invoice.

The pay button posts the order total from the browser. **Before shipping, always check in BTCPay that the paid invoice for the order number matches the order total** sent on WhatsApp.

## Not done yet
- No server-side order storage; orders arrive by WhatsApp and BTCPay.
- Shipping is invoiced separately.
- Terms of Sale and FAQ are English-only drafts and need legal review before launch.
