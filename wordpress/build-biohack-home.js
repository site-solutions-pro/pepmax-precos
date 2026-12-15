// Builds the "biohack" style home preview for maxpeptides.us.
// Run inside a logged-in wp-admin tab: it reads products over the WC REST API
// and creates or updates the page with slug "home-biohack-preview".
(async () => {
  const nonce = await fetch('/wp-admin/admin-ajax.php?action=rest-nonce').then(r => r.text());
  const H = { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' };
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const vial = (name, dose) => {
    const n = esc(name), d = esc(dose), short = n.length > 18 ? n.slice(0, 17) + '…' : n;
    const font = short.length > 13 ? 18 : short.length > 9 ? 21 : 24;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="70 20 280 465"><defs><linearGradient id="g" x1="0" x2="1"><stop stop-color="#9aa9b2"/><stop offset=".12" stop-color="#f6fbff"/><stop offset=".34" stop-color="#c8d5dc"/><stop offset=".58" stop-color="#fbfdff"/><stop offset=".84" stop-color="#91a4ae"/><stop offset="1" stop-color="#e6eef2"/></linearGradient><linearGradient id="c" x1="0" x2="1"><stop stop-color="#78858d"/><stop offset=".22" stop-color="#eaf0f3"/><stop offset=".5" stop-color="#9da8ae"/><stop offset=".76" stop-color="#f2f5f7"/><stop offset="1" stop-color="#68767d"/></linearGradient></defs><ellipse cx="210" cy="468" rx="98" ry="17" fill="#000" opacity=".44"/><rect x="127" y="43" width="166" height="57" rx="17" fill="url(#c)" stroke="#bdc8cd"/><rect x="143" y="92" width="134" height="31" rx="8" fill="#151a1d"/><path d="M151 116h118l18 34v246c0 28-20 48-47 48h-60c-27 0-47-20-47-48V150z" fill="url(#g)" stroke="#afbdc5" stroke-width="3"/><rect x="143" y="192" width="134" height="184" rx="3" fill="#090d10" stroke="#202d33"/><text x="210" y="229" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="25" font-weight="600" fill="#f7fafb">Pep<tspan fill="#20dfff">MAX</tspan></text><line x1="160" y1="248" x2="260" y2="248" stroke="#1e2a30"/><text x="210" y="292" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="${font}" font-weight="600" fill="#fff">${short}</text><text x="210" y="322" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="9" font-weight="600" letter-spacing="1.7" fill="#9bacb4">RESEARCH COMPOUND</text><text x="210" y="348" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="9" font-weight="600" letter-spacing="1.3" fill="#74858e">FOR RESEARCH USE ONLY</text><line x1="166" y1="362" x2="203" y2="362" stroke="#20dfff" stroke-width="3"/><text x="210" y="405" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="16" font-weight="600" fill="#20dfff">${d}</text></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  };

  // Featured compounds (WP slugs). Avoids GLP-1 class compounds on the front page.
  const featured = ['bpc-157', 'tb-500', 'epitalon', 'mots-c', 'ghk-cu', 'selank', 'nad-plus', 'kpv'];
  const all = [];
  for (const page of [1, 2]) {
    const r = await fetch(`/wp-json/wc/v3/products?per_page=100&page=${page}&status=publish&_fields=id,name,slug,permalink,price,sku,attributes`, { headers: H }).then(r => r.json());
    all.push(...r);
  }
  const bySlug = Object.fromEntries(all.map(p => [p.slug, p]));
  const picks = featured.map(s => bySlug[s]).filter(Boolean);
  const total = all.length;
  const doseOf = p => {
    const a = (p.attributes || []).find(x => /presentation/i.test(x.name));
    return a && a.options && a.options[0] ? a.options[0] : '';
  };
  const UP = '/wp-content/uploads/2026/12/';
  const photo = p => (window.__cutUrls && window.__cutUrls[p.slug]) || '';
  const path = u => { try { return new URL(u).pathname } catch { return u } };

  const ticker = all.slice(0, 40).map(p => `<span>${esc(p.name)} <b>$${Number(p.price || 0).toFixed(2)}</b></span>`).join('');
  const cards = picks.map((p, i) => `
<a class="bh-card" href="${path(p.permalink)}">
 <div class="bh-card-top"><span>CMP-${String(i + 1).padStart(3, '0')}</span><span>${esc(p.sku || 'RUO')}</span></div>
 <div class="bh-card-media"><img src="${photo(p) || vial(p.name, doseOf(p))}" alt="${esc(p.name)} research vial" loading="lazy"></div>
 <div class="bh-card-info"><h3>${esc(p.name)}</h3><div class="bh-card-row"><strong>from $${Number(p.price || 0).toFixed(2)}</strong><em>View specs →</em></div></div>
</a>`).join('');

  // DNA helix: two strands of dots with rungs, animated with CSS.
  let helix = '';
  for (let i = 0; i < 22; i++) {
    const d = (i * -0.18).toFixed(2);
    helix += `<div class="bh-rung" style="top:${i * 4.5}%;animation-delay:${d}s"><i></i><b></b><i></i></div>`;
  }

  const css = `
.bh{--bg:#03070a;--panel:#071016;--line:#14303a;--cyan:#20dff7;--lime:#b8ff3c;--mag:#ff2aa8;--text:#eef6f8;--muted:#8fa3ab;--mono:"JetBrains Mono",ui-monospace,Menlo,monospace;background:var(--bg);color:var(--text);font:15px/1.6 "Inter",system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip;width:100%;max-width:none!important;margin:0!important}
.bh *{box-sizing:border-box}.bh a{color:inherit;text-decoration:none}.bh h1,.bh h2,.bh h3{color:var(--text);margin:0;font-family:"Space Grotesk","Inter",sans-serif}
.bh-wrap{width:min(1320px,calc(100% - 48px));margin:0 auto}
.bh-grid-bg{background-image:linear-gradient(rgba(32,223,247,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(32,223,247,.05) 1px,transparent 1px);background-size:44px 44px}
.bh-ticker{border-bottom:1px solid var(--line);background:#02090c;overflow:hidden;white-space:nowrap;font:500 11px var(--mono);color:var(--muted);letter-spacing:.08em}
.bh-ticker-in{display:inline-flex;gap:34px;padding:9px 0;animation:bh-scroll 70s linear infinite}
.bh-ticker b{color:var(--cyan);font-weight:500}.bh-ticker .bh-ruo{color:var(--lime)}
@keyframes bh-scroll{to{transform:translateX(-50%)}}
.bh-head{position:sticky;top:0;z-index:50;background:rgba(3,7,10,.86);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.bh-head-in{display:flex;align-items:center;gap:28px;height:70px}
.bh-brand{font:700 24px "Space Grotesk",sans-serif;letter-spacing:-.04em}.bh-brand span{color:var(--cyan)}
.bh-brand small{display:block;font:500 9px var(--mono);letter-spacing:.24em;color:var(--muted);margin-top:2px}
.bh-nav{display:flex;gap:26px;margin-left:auto;font:500 12px var(--mono);letter-spacing:.1em;text-transform:uppercase}
.bh-nav a{color:#c9d6da}.bh-nav a:hover{color:var(--cyan)}
.bh-cta{border:1px solid var(--cyan);color:var(--cyan)!important;padding:9px 16px;font:600 12px var(--mono);letter-spacing:.1em}
.bh-cta:hover{background:var(--cyan);color:#021014!important}
.bh-hero{position:relative;border-bottom:1px solid var(--line);background:radial-gradient(circle at 75% 45%,rgba(32,223,247,.16),transparent 32%),radial-gradient(circle at 92% 85%,rgba(184,255,60,.08),transparent 25%),radial-gradient(circle at 10% 100%,rgba(255,42,168,.06),transparent 30%),var(--bg)}
.bh-hero-in{display:grid;grid-template-columns:1.05fr .95fr;gap:40px;min-height:640px;align-items:center;padding:70px 0}
.bh-tag{display:inline-flex;align-items:center;gap:10px;font:500 11px var(--mono);letter-spacing:.22em;color:var(--lime);border:1px solid rgba(184,255,60,.35);padding:7px 12px;background:rgba(184,255,60,.05)}
.bh-tag i{width:7px;height:7px;border-radius:50%;background:var(--lime);box-shadow:0 0 12px var(--lime);animation:bh-blink 1.6s infinite}
@keyframes bh-blink{50%{opacity:.25}}
.bh-hero h1{margin-top:26px;font-size:clamp(3rem,6vw,5.9rem);line-height:.93;letter-spacing:-.05em;font-weight:600}
.bh-hero h1 span{background:linear-gradient(90deg,var(--cyan),var(--lime));-webkit-background-clip:text;background-clip:text;color:transparent}
.bh-hero p.bh-lead{margin:26px 0 0;max-width:560px;color:#b9c8cd;font-size:17px}
.bh-actions{display:flex;gap:14px;margin-top:34px;flex-wrap:wrap}
.bh-btn{display:inline-flex;align-items:center;gap:22px;padding:15px 22px;font:600 13px var(--mono);letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--cyan)}
.bh-btn.p{background:var(--cyan);color:#021014!important;box-shadow:0 0 34px rgba(32,223,247,.35)}
.bh-btn.p:hover{background:#7ff2ff}.bh-btn.s{color:var(--text)}.bh-btn.s:hover{border-color:var(--lime);color:var(--lime)!important}
.bh-readout{margin-top:44px;display:grid;grid-template-columns:repeat(3,1fr);max-width:560px;border:1px solid var(--line);background:rgba(7,16,22,.7)}
.bh-readout div{padding:14px 16px;border-right:1px solid var(--line)}.bh-readout div:last-child{border-right:0}
.bh-readout small{display:block;font:500 10px var(--mono);letter-spacing:.18em;color:var(--muted)}
.bh-readout b{display:block;margin-top:4px;font:600 20px var(--mono);color:var(--cyan)}
.bh-viz{position:relative;overflow:hidden;height:560px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(3,7,10,.55),rgba(3,7,10,.25) 40%,rgba(3,7,10,.75)),url(/wp-content/uploads/2026/12/pepmax-cinematic-lab-hero-v1.webp) 62% center/cover no-repeat}
.bh-viz:before,.bh-viz:after{content:"";position:absolute;width:22px;height:22px;border:2px solid var(--cyan)}
.bh-viz:before{top:-1px;left:-1px;border-right:0;border-bottom:0}.bh-viz:after{bottom:-1px;right:-1px;border-left:0;border-top:0}
.bh-viz-label{position:absolute;font:500 10px var(--mono);letter-spacing:.16em;color:var(--muted);z-index:3}
.bh-viz-label b{color:var(--lime);font-weight:500}
.bh-l1{top:16px;left:18px}.bh-l2{top:16px;right:18px;text-align:right}.bh-l3{bottom:16px;left:18px}.bh-l4{bottom:16px;right:18px;text-align:right}
.bh-helix{position:absolute;left:24%;top:9%;width:150px;opacity:.85;height:82%;transform:translateX(-50%)}
.bh-rung{position:absolute;left:0;right:0;height:10px;display:flex;align-items:center;justify-content:space-between;animation:bh-twist 3.4s ease-in-out infinite}
.bh-rung i{width:12px;height:12px;border-radius:50%;background:var(--cyan);box-shadow:0 0 14px var(--cyan)}
.bh-rung i:last-child{background:var(--mag);box-shadow:0 0 14px var(--mag)}
.bh-rung b{flex:1;height:2px;margin:0 4px;background:linear-gradient(90deg,rgba(32,223,247,.7),rgba(184,255,60,.6),rgba(255,42,168,.7))}
@keyframes bh-twist{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
.bh-scan{position:absolute;left:0;right:0;height:80px;background:linear-gradient(180deg,transparent,rgba(184,255,60,.12),transparent);animation:bh-scanmv 5s linear infinite;z-index:2}
@keyframes bh-scanmv{from{top:-80px}to{top:100%}}
.bh-viz-vial{position:absolute;right:5%;bottom:6%;width:150px;filter:drop-shadow(0 24px 26px rgba(0,0,0,.7));z-index:2}
.bh-viz-vial.b{right:30%;bottom:9%;width:118px;opacity:.95}
.bh-chart{position:absolute;left:18px;right:18px;bottom:46px;height:70px;opacity:.55;z-index:1}
.bh-sec{padding:96px 0;border-bottom:1px solid var(--line)}
.bh-sec-head{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:34px}
.bh-kicker{font:500 11px var(--mono);letter-spacing:.24em;color:var(--lime)}
.bh-sec-head h2{margin-top:10px;font-size:clamp(2rem,3.4vw,3rem);letter-spacing:-.04em;font-weight:600}
.bh-sec-head p{margin:8px 0 0;color:var(--muted);max-width:520px}
.bh-link{font:600 12px var(--mono);letter-spacing:.1em;color:var(--cyan);text-transform:uppercase;white-space:nowrap}
.bh-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.bh-card{position:relative;display:flex;flex-direction:column;border:1px solid var(--line);background:linear-gradient(180deg,#081319,#050b0f);transition:.2s}
.bh-card:hover{border-color:var(--cyan);transform:translateY(-3px);box-shadow:0 18px 40px rgba(32,223,247,.12)}
.bh-card-top{display:flex;justify-content:space-between;padding:12px 14px;font:500 10px var(--mono);letter-spacing:.14em;color:var(--muted);border-bottom:1px solid var(--line)}
.bh-card-media{height:280px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 78%,rgba(32,223,247,.14),transparent 45%)}
.bh-card-media img{height:250px;width:auto;max-width:88%;object-fit:contain;filter:drop-shadow(0 22px 22px rgba(0,0,0,.6))}
.bh-card-info{padding:16px;border-top:1px solid var(--line)}
.bh-card-info h3{font-size:19px;font-weight:600;letter-spacing:-.02em}
.bh-card-row{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font:500 12px var(--mono)}
.bh-card-row strong{color:var(--cyan);font-weight:600}.bh-card-row em{font-style:normal;color:var(--muted)}
.bh-card:hover .bh-card-row em{color:var(--lime)}
.bh-classes{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.bh-class{position:relative;padding:26px 22px 24px;min-height:210px;border:1px solid var(--line);background:var(--panel);display:flex;flex-direction:column;overflow:hidden}
.bh-class:hover{border-color:var(--lime)}
.bh-class .ix{font:500 11px var(--mono);color:var(--lime);letter-spacing:.18em}
.bh-class h3{margin-top:auto;font-size:22px;font-weight:600}
.bh-class p{margin:6px 0 0;color:var(--muted);font-size:13px}
.bh-class svg{position:absolute;right:-10px;top:10px;width:130px;opacity:.35}
.bh-std{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid var(--line)}
.bh-std div{padding:32px 28px;border-right:1px solid var(--line)}.bh-std div:last-child{border-right:0}
.bh-std .n{font:600 40px var(--mono);color:var(--cyan);letter-spacing:-.04em}
.bh-std h3{margin-top:10px;font-size:18px;font-weight:600}.bh-std p{margin:6px 0 0;color:var(--muted);font-size:14px}
.bh-ruo-band{padding:30px 0;background:repeating-linear-gradient(135deg,rgba(184,255,60,.06) 0 14px,transparent 14px 28px),#050b0e;border-bottom:1px solid var(--line)}
.bh-ruo-band .bh-wrap{display:flex;gap:22px;align-items:center;flex-wrap:wrap}
.bh-ruo-band b{font:600 13px var(--mono);letter-spacing:.2em;color:var(--lime)}
.bh-ruo-band p{margin:0;color:#c3d0d4;font-size:14px;max-width:880px}
.bh-foot{padding:54px 0 26px}
.bh-foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px}
.bh-foot nav{display:grid;gap:8px;align-content:start}
.bh-foot nav b{font:600 11px var(--mono);letter-spacing:.18em;color:var(--muted);margin-bottom:4px}
.bh-foot nav a{color:#c1ced2;font-size:14px}.bh-foot nav a:hover{color:var(--cyan)}
.bh-foot p{color:var(--muted);font-size:13px;max-width:300px}
.bh-foot-bottom{margin-top:40px;padding-top:16px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font:500 11px var(--mono);letter-spacing:.1em;color:#6c8088}
@media(max-width:1020px){.bh-hero-in{grid-template-columns:1fr;min-height:0}.bh-viz{height:440px}.bh-cards,.bh-classes{grid-template-columns:repeat(2,1fr)}.bh-nav{display:none}.bh-foot-grid{grid-template-columns:1fr 1fr}}
@media(max-width:620px){.bh-wrap{width:calc(100% - 28px)}.bh-cards,.bh-classes,.bh-std{grid-template-columns:1fr}.bh-std div{border-right:0;border-bottom:1px solid var(--line)}.bh-readout{grid-template-columns:1fr}.bh-readout div{border-right:0;border-bottom:1px solid var(--line)}.bh-sec{padding:64px 0}.bh-sec-head{flex-direction:column;align-items:flex-start}.bh-foot-grid{grid-template-columns:1fr}.bh-cta{display:none}}
@media(prefers-reduced-motion:reduce){.bh *{animation:none!important}}
body{background:#03070a!important;margin:0}.wp-site-blocks{padding:0!important}.wp-site-blocks>*,.wp-block-post-content>*{margin-block-start:0!important;max-width:none!important}`;

  const molecule = `<svg viewBox="0 0 120 120" fill="none" stroke="#20dff7" stroke-width="1.5"><circle cx="20" cy="30" r="6"/><circle cx="60" cy="18" r="8"/><circle cx="98" cy="40" r="6"/><circle cx="70" cy="70" r="9"/><circle cx="30" cy="88" r="6"/><circle cx="96" cy="100" r="5"/><path d="M25 28 52 20M67 22l25 14M94 45 76 63M62 74 35 85M76 77l16 19M64 26l5 35"/></svg>`;
  const chart = `<svg class="bh-chart" viewBox="0 0 400 70" preserveAspectRatio="none"><polyline fill="none" stroke="#b8ff3c" stroke-width="1.5" points="0,52 20,48 40,50 60,38 80,42 100,30 120,34 140,22 160,28 180,18 200,24 220,14 240,20 260,12 280,18 300,9 320,15 340,8 360,12 380,6 400,10"/><polyline fill="none" stroke="#20dff7" stroke-width="1" stroke-dasharray="3 4" points="0,60 40,58 80,55 120,50 160,47 200,44 240,40 280,36 320,33 360,29 400,26"/></svg>`;
  const WA = 'https://wa.me/14077519801';

  const html = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet"><style>${css}</style>
<div class="bh">
<div class="bh-ticker"><div class="bh-ticker-in"><span class="bh-ruo">// FOR LABORATORY RESEARCH USE ONLY</span>${ticker}<span class="bh-ruo">// FOR LABORATORY RESEARCH USE ONLY</span>${ticker}</div></div>
<header class="bh-head"><div class="bh-wrap bh-head-in">
<a class="bh-brand" href="/">Pep<span>MAX</span><small>RESEARCH LAB SUPPLY</small></a>
<nav class="bh-nav"><a href="/shop/">Catalog</a><a href="#featured">Featured</a><a href="#classes">Compound classes</a><a href="/faq/">FAQ</a><a href="${WA}" target="_blank" rel="noopener">Contact</a></nav>
<a class="bh-cta" href="/shop/">Open catalog</a>
</div></header>
<section class="bh-hero bh-grid-bg"><div class="bh-wrap bh-hero-in">
<div>
<span class="bh-tag"><i></i>SYSTEM ONLINE // ${total} COMPOUNDS INDEXED</span>
<h1>Advanced compounds for <span>next-gen research.</span></h1>
<p class="bh-lead">A precision catalog of peptides and research compounds for laboratories exploring cellular signaling, regeneration models and molecular biology. Clear presentations, transparent pricing, one place.</p>
<div class="bh-actions"><a class="bh-btn p" href="/shop/">Explore catalog →</a><a class="bh-btn s" href="#featured">Featured compounds</a></div>
<div class="bh-readout"><div><small>CATALOG</small><b>${total}</b></div><div><small>PRICING</small><b>USD/vial</b></div><div><small>USE</small><b>RUO</b></div></div>
</div>
<div class="bh-viz" aria-hidden="true">
<div class="bh-viz-label bh-l1">SEQ.VIEW // <b>LIVE</b></div><div class="bh-viz-label bh-l2">PEPTIDE CHAIN<br>MODEL 3D-α</div>
<div class="bh-viz-label bh-l3">LAB GRADE CATALOG</div><div class="bh-viz-label bh-l4">IN VITRO // <b>RUO</b></div>
<div class="bh-scan"></div><div class="bh-helix">${helix}</div>${chart}
<img class="bh-viz-vial b" src="${(window.__cutUrls||{})['tb-500'] || vial('TB-500', '10 mg')}" alt=""><img class="bh-viz-vial" src="${(window.__cutUrls||{})['bpc-157'] || vial('BPC-157', '10 mg')}" alt="">
</div>
</div></section>
<section class="bh-sec" id="featured"><div class="bh-wrap">
<div class="bh-sec-head"><div><div class="bh-kicker">// 01 FEATURED</div><h2>Featured research compounds</h2><p>A selection from the catalog. Open any compound for presentations, pricing and technical details.</p></div><a class="bh-link" href="/shop/">All ${total} compounds →</a></div>
<div class="bh-cards">${cards}</div>
</div></section>
<section class="bh-sec bh-grid-bg" id="classes"><div class="bh-wrap">
<div class="bh-sec-head"><div><div class="bh-kicker">// 02 INDEX</div><h2>Compound classes</h2><p>Browse the catalog by structure and format.</p></div><a class="bh-link" href="/shop/">Browse all →</a></div>
<div class="bh-classes">
<a class="bh-class" href="/shop/"><span class="ix">C-01</span>${molecule}<h3>Peptides</h3><p>Single-sequence research peptides.</p></a>
<a class="bh-class" href="/shop/"><span class="ix">C-02</span>${molecule}<h3>Peptide blends</h3><p>Multi-compound research presentations.</p></a>
<a class="bh-class" href="/shop/"><span class="ix">C-03</span>${molecule}<h3>Bioregulators</h3><p>Short-chain peptide reference materials.</p></a>
<a class="bh-class" href="/shop/"><span class="ix">C-04</span>${molecule}<h3>Research chemicals</h3><p>Specialty compounds and reagents.</p></a>
</div></div></section>
<section class="bh-sec"><div class="bh-wrap">
<div class="bh-sec-head"><div><div class="bh-kicker">// 03 STANDARDS</div><h2>Built for serious labs</h2></div></div>
<div class="bh-std">
<div><div class="n">01</div><h3>Clear catalog data</h3><p>Every compound listed with its presentations, SKU and per-vial price.</p></div>
<div><div class="n">02</div><h3>Research-only sales</h3><p>Buyers confirm they are 21+ and purchasing for laboratory research at checkout.</p></div>
<div><div class="n">03</div><h3>Direct support</h3><p>Questions about an order or a compound? Talk to us on WhatsApp.</p></div>
</div></div></section>
<div class="bh-ruo-band"><div class="bh-wrap"><b>⚠ RESEARCH USE ONLY</b><p>All products are sold strictly for laboratory research. Not for human or veterinary use, not for diagnostic or therapeutic use. Nothing on this site is medical advice.</p></div></div>
<footer class="bh-foot"><div class="bh-wrap">
<div class="bh-foot-grid">
<div><a class="bh-brand" href="/">Pep<span>MAX</span><small>RESEARCH LAB SUPPLY</small></a><p>Laboratory research compounds, cataloged with clear presentations and pricing.</p></div>
<nav><b>CATALOG</b><a href="/shop/">All compounds</a><a href="#featured">Featured</a><a href="/cart/">Cart</a></nav>
<nav><b>SUPPORT</b><a href="/faq/">FAQ</a><a href="${WA}">WhatsApp +1 407 751 9801</a></nav>
<nav><b>POLICIES</b><a href="/terms-of-sale/">Terms of Sale</a><a href="/purchase-and-returns-policy/">Returns Policy</a></nav>
</div>
<div class="bh-foot-bottom"><span>© 2026 PepMAX</span><span>FOR LABORATORY RESEARCH USE ONLY // 21+</span></div>
</div></footer>
</div>`.replace(/\n/g, '');

  const content = '<!-- wp:html -->\n' + html + '\n<!-- /wp:html -->';
  const existing = await fetch('/wp-json/wp/v2/pages?slug=home-biohack-preview&status=any&_fields=id', { headers: H }).then(r => r.json());
  const body = JSON.stringify({ title: 'Home Biohack (preview)', slug: 'home-biohack-preview', status: 'publish', content, template: 'pepmax-blank' });
  const url = existing[0] ? `/wp-json/wp/v2/pages/${existing[0].id}` : '/wp-json/wp/v2/pages';
  const res = await fetch(url, { method: 'POST', headers: H, body }).then(r => r.json());
  window.__bh = { id: res.id, link: res.link, len: content.length, picks: picks.map(p => p.slug), missing: featured.filter(s => !bySlug[s]) };
})().catch(e => { window.__bh = { err: String(e) } });
