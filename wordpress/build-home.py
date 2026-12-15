import re, json
U='https://maxpeptides.us/wp-content/uploads/2026/12/'
a=open('/tmp/home/a.css').read(); b=open('/tmp/home/b.css').read()
css=a+'\n'+b
css=re.sub(r'@import url\([^)]*\);','',css)
css=re.sub(r'url\(data:image/[a-z]+;base64,[^)]*\)','none',css)
css=css.replace('url("images/home/','url("'+U)
css=re.sub(r'\.vial-label[^{]*\{[^}]*\}','',css)
css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
def pre(sel):
    out=[]
    for s in sel.split(','):
        s=s.strip()
        if not s: continue
        if s in (':root','html','body'): out.append('.pmx'); continue
        if s=='*': out.append('.pmx,.pmx *'); continue
        out.append('.pmx '+s)
    return ','.join(out)
def proc(block):
    res=''; i=0
    while i<len(block):
        j=block.find('{',i)
        if j<0: break
        sel=block[i:j].strip()
        if sel.startswith('@media'):
            depth=1;k=j+1
            while depth: 
                if block[k]=='{':depth+=1
                elif block[k]=='}':depth-=1
                k+=1
            res+=sel+'{'+proc(block[j+1:k-1])+'}'; i=k; continue
        k=block.find('}',j)
        body=block[j+1:k]
        if body.strip() and sel: res+=pre(sel)+'{'+body+'}'
        i=k+1
    return res
c=proc(css)
c=c.replace('.pmx .hero-approved .hero-photo','.pmx .hero-approved .hero-photo')
extra='''
body{background:#020607!important;margin:0}
.wp-site-blocks{padding:0!important}.wp-site-blocks>*,.wp-block-post-content>*{margin-block-start:0!important;max-width:none!important}
.pmx{background:#020607;color:#f8fbfc;font:14px/1.58 "Poppins",system-ui,sans-serif;-webkit-font-smoothing:antialiased;margin:0!important;max-width:none!important;width:100%}
.pmx a{color:inherit}.pmx h1,.pmx h2,.pmx h3{color:#f8fbfc;font-family:inherit}
.pmx .utility-in{font-size:9px}.pmx .desktop-nav a{font-size:12px}.pmx .brand small{font-size:7px}
.pmx .product-media{height:310px}
.pmx .commerce-card .pmx-from{color:#97a5ab;font-size:11px}
.pmx .home-add{display:flex;align-items:center;justify-content:center;text-decoration:none;color:#021014!important}
.pmx .ruo-band{border-top:1px solid #1c2d34;background:#041015;color:#a9b6bb;font-size:11px;letter-spacing:.06em;text-align:center;padding:16px 20px}
@media(max-width:980px){.pmx .desktop-nav{display:flex!important;flex-wrap:wrap;gap:14px;margin-left:0}.pmx .header-icons{display:flex!important}.pmx .header-inner{height:auto;padding:14px 0;flex-wrap:wrap;gap:14px}}
.pmx .ruo-band b{color:#20dff7;letter-spacing:.2em;font-size:10px}
'''
FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">'
prods=[("BPC-157","bpc-157","https://maxpeptides.us/wp-content/uploads/2026/12/bc5.webp",25),
("TB-500","tb-500","https://maxpeptides.us/wp-content/uploads/2026/12/tb5.png",33),
("CJC-1295 with DAC","cjc-1295-com-dac","https://maxpeptides.us/wp-content/uploads/2026/12/cd5.png",40),
("Ipamorelin","ipamorelin",U+"pmx-ipamorelin.png",28)]
cards=''.join(f'''<article class="product-card commerce-card"><a class="product-media" href="/produto/{s}/" aria-label="{n} product page"><img src="{img}" alt="{n} research vial" loading="lazy"></a><div class="product-info"><h3>{n}</h3><div class="home-price"><span class="pmx-from">From </span>${p:.2f}</div><a class="home-add" href="/produto/{s}/">View Product</a></div></article>''' for n,s,img,p in prods)
WA='https://wa.me/14077519801'
html=f'''{FONT}<style>{c}{extra}</style>
<div class="pmx">
<div class="utility"><div class="shell utility-in"><span>⚗</span><b>RESEARCH GRADE COMPOUNDS</b><i></i><span>GLOBAL DELIVERY</span><div class="utility-lang"><a class="active" href="/">EN</a></div></div></div>
<header class="site-header"><div class="shell header-inner">
<a class="brand" href="/">Max<span>Peptides</span><small>RESEARCH TODAY.<br>A CLEARER TOMORROW.</small></a>
<nav class="desktop-nav"><a href="/shop/">Shop</a><a href="#new">New Arrivals</a><a href="/faq/">FAQ</a><a href="/terms-of-sale/">Terms</a><a href="{WA}" target="_blank" rel="noopener">Contact</a></nav>
<div class="header-icons"><a href="/shop/" aria-label="Search">⌕</a><a href="/cart/" class="cart" aria-label="Cart">🛒</a></div>
<a class="menu-toggle" href="/shop/" aria-label="Shop" style="display:none"></a>
</div></header>
<main>
<section class="hero hero-approved"><div class="shell hero-grid"><div class="hero-copy">
<p class="eyebrow">HIGH-PURITY RESEARCH COMPOUNDS</p>
<h1>Research compounds, <span>simplified.</span></h1>
<p>Professional catalog for laboratory research. Clear variants. Fast browsing.</p>
<div class="hero-actions"><a class="btn primary" href="/shop/">Shop Catalog <span>→</span></a><a class="btn secondary" href="#new">Browse New Arrivals <span>→</span></a></div>
<div class="research-only"><i></i>FOR RESEARCH USE ONLY</div>
</div>
<div class="hero-scene hero-photo" role="img" aria-label="Research vials in a dark laboratory setting"><div class="scene-copy">PURITY<br>INTEGRITY<br>KNOWLEDGE<br>PROGRESS<i></i></div></div>
</div></section>
<section class="section shell arrivals" id="new">
<div class="section-head"><div><h2>New <span>Arrivals</span></h2><p>The latest additions to our research compound catalog.</p></div><a href="/shop/">View All Products →</a></div>
<div class="product-grid arrivals-grid">{cards}</div>
</section>
<section class="category shell">
<div class="section-head"><div><h2>Browse by Category</h2><p>Explore our research compound catalog.</p></div><a href="/shop/">View All Products →</a></div>
<div class="category-grid visual-categories">
<a href="/shop/" class="category-card category-peptides"><span class="category-visual" aria-hidden="true"></span><div><h3>Peptides</h3><p>Research compounds</p></div><b>→</b></a>
<a href="/shop/" class="category-card category-chemicals"><span class="category-visual" aria-hidden="true"></span><div><h3>Research Chemicals</h3><p>Specialty compounds</p></div><b>→</b></a>
<a href="/shop/" class="category-card category-supplies"><span class="category-visual" aria-hidden="true"></span><div><h3>Lab Supplies</h3><p>Essentials</p></div><b>→</b></a>
<a href="/shop/" class="category-card category-bundles"><span class="category-visual" aria-hidden="true"></span><div><h3>Bundles</h3><p>Curated collections</p></div><b>→</b></a>
</div></section>
<section class="trust"><div class="shell trust-grid">
<article><b>◇</b><h3>Research Only</h3><p>Cataloged for laboratory research.</p></article>
<article><b>⚗</b><h3>Quality Assured</h3><p>Consistent catalog and documentation standards.</p></article>
<article><b>▣</b><h3>Global Shipping</h3><p>Commercial support for research customers.</p></article>
<article><b>□</b><h3>Trusted Resource</h3><p>Clear product information in one place.</p></article>
</div></section>
</main>
<footer class="site-footer"><div class="shell footer-grid">
<div><a class="brand footer-brand" href="/">Max<span>Peptides</span></a><p>Laboratory research compounds.</p></div>
<nav><b>Shop</b><a href="/shop/">All Products</a><a href="#new">New Arrivals</a><a href="/cart/">Cart</a></nav>
<nav><b>Support</b><a href="/faq/">FAQ</a><a href="/terms-of-sale/">Terms of Sale</a><a href="/purchase-and-returns-policy/">Returns Policy</a><a href="{WA}">WhatsApp +1 407 751 9801</a></nav>
<div class="footer-mark">SCIENCE<br>FUELS<br>POSSIBILITY<i></i></div>
</div>
<div class="shell footer-bottom"><span>© 2026 Max Peptides.</span><span>FOR LABORATORY RESEARCH USE ONLY. NOT FOR HUMAN OR VETERINARY USE. 21+.</span></div>
</footer>
</div>'''
html=html.replace('\n','')
content='<!-- wp:html -->\n'+html+'\n<!-- /wp:html -->'
json.dump({'content':content},open('/tmp/home/page.json','w'))
print(len(content))
