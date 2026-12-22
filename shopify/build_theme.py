#!/usr/bin/env python3
"""Build the Shopify theme (shopify/theme/) from the static site in the repo root.

The static pages stay the source of truth until launch: re-run this after editing
them and the theme follows. Layout follows Shopify's Skeleton theme: layout/,
templates/, sections/ (with header/footer groups), blocks/, snippets/, assets/,
config/, locales/. Paid guide PDFs are never read or copied here.
"""
import json, os, re, shutil, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'shopify', 'theme')
PARTS = os.path.join(ROOT, 'shopify', 'parts')      # hand-written Liquid
DOMAIN = 'https://metaneoacademy.com'

# product handles in Shopify
H = {'series': 'meta-neo-series', 'algorithm': 'the-algorithm-decoded',
     'engine': 'the-content-engine-playbook', 'strategy': 'the-social-media-game-strategy'}
WHOP = {
    'https://whop.com/metaneo/metaneoseries/': H['series'],
    'https://whop.com/metaneo/the-algorithm-decoded/': H['algorithm'],
    'https://whop.com/metaneo/the-content-engine-playbook/': H['engine'],
    'https://whop.com/metaneo/the-social-media-game-strategy/': H['strategy'],
}
# old page -> new path
URLS = {
    'index.html': '/', 'ebooks.html': '/collections/guides', 'mission.html': '/pages/mission',
    'policies.html': '/pages/legal', 'free.html': '/pages/free-guide',
    'thank-you.html': '/pages/free-guide-download', 'blog.html': '/blogs/articles',
    'blog-why-social-media-isnt-bringing-customers.html': '/blogs/articles/why-social-media-isnt-bringing-customers',
    'blog-3-gap-framework.html': '/blogs/articles/why-social-media-isnt-bringing-customers',
    'book.html': '/products/' + H['algorithm'], 'book-content-engine.html': '/products/' + H['engine'],
    'book-game-strategy.html': '/products/' + H['strategy'], 'order-confirmation.html': '/',
    'guides.html': '/', 'discovery.html': '/', '404.html': '/',
}
FILES = ('.mp4', '.pdf')            # served from Shopify Files (Content > Files)
ASSET_RE = r'[\w.-]+\.(?:webp|png|jpe?g|svg|gif|mp4|pdf)'

# key -> (source page, template file, section name, label)
PAGES = {
    'library':  ('ebooks.html', 'collection.guides', 'main-library', 'Guides library'),
    'mission':  ('mission.html', 'page.mission', 'main-mission', 'Mission'),
    'legal':    ('policies.html', 'page.legal', 'main-legal', 'Legal'),
    'free':     ('free.html', 'page.free-guide', 'main-free-guide', 'Free guide'),
    'download': ('thank-you.html', 'page.free-guide-download', 'main-free-download', 'Free guide download'),
    'notfound': ('404.html', '404', 'main-404', '404'),
    'algorithm': ('book.html', 'product.algorithm', 'main-book-algorithm', 'Book: Algorithm'),
    'strategy': ('book-game-strategy.html', 'product.game-strategy', 'main-book-strategy', 'Book: Game Strategy'),
    'engine':   ('book-content-engine.html', 'product.content-engine', 'main-book-engine', 'Book: Content Engine'),
}
# copy that named Whop as the checkout
TEXT = [
    ('Secure checkout on Whop', 'Secure checkout by Shopify'),
    ('Secure checkout via Whop', 'Secure checkout by Shopify'),
    ('Why Whop and not your own checkout?', 'How do checkout and delivery work?'),
    ('Because Whop handles the payment, the VAT and the file delivery properly, and keeps your library in one place so you can re-download it on any device. Your card details never touch this site. The reviews on this page are on Whop for the same reason. They are verified there, not collected here.',
     'Checkout is run by Shopify, so your card details never touch this site. As soon as the payment goes through, your download link appears on the order confirmation page and arrives by email. The reviews on this page are on Whop, where the guides were first sold. They are verified there, not collected here.'),
    ('open your Whop orders or message', 'email hello@metaneoacademy.com or message'),
    ('target="_blank" rel="noopener">your Whop orders</a>', '>email us</a>'),
    ('open <a href="mailto:', '<a href="mailto:'),
    ('<li><strong>Whop Pixel</strong> — connects a visit to this site with a purchase on Whop, so we can tell which pages lead to sales.</li>', ''),
    ('Whop click. We do NOT repeat', 'checkout-link click. We do NOT repeat'),
    # legal page: processor swap only; the owner reviews the rest
    ('processed securely by Whop', 'processed securely by Shopify'),
    ('Whop (payments and product delivery)', 'Shopify (payments and product delivery)'),
    ('Google Analytics, Meta and Whop (analytics and advertising, only with consent)', 'Google Analytics and Meta (analytics and advertising, only with consent)'),
    ('Google, Meta and Whop for analytics and advertising', 'Google and Meta for analytics and advertising'),
    ('share data with Google, Meta and Whop respectively', 'share data with Google and Meta respectively'),
]


def read(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def write(p, s):
    p = os.path.join(OUT, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)


def asset_tag(name):
    f = 'file_url' if name.endswith(FILES) else 'asset_url'
    return "{{ '%s' | %s }}" % (name, f)


def map_url(u, jsonld=False):
    """Rewrite one URL found in an attribute or JSON-LD."""
    if u in WHOP:
        if jsonld: return DOMAIN + '/products/' + WHOP[u]
        return "{%% render 'buy-url', handle: '%s' %%}" % WHOP[u]
    if u == 'https://whop.com/orders': return 'mailto:hello@metaneoacademy.com'
    bare = u[len(DOMAIN) + 1:] if u.startswith(DOMAIN + '/') else u
    page, _, frag = bare.partition('#')
    if page in URLS:
        new = URLS[page] + ('#' + frag if frag else '')
        if jsonld or u.startswith(DOMAIN): return DOMAIN + new.rstrip('/') if new != '/' else DOMAIN + '/'
        if new == '/' or new.startswith('/#'): return '{{ routes.root_url }}' + new[1:]
        if new.startswith('/collections/'): return '{{ routes.collections_url }}' + new[len('/collections'):]
        return new
    if re.fullmatch(ASSET_RE, bare):
        return ('https:' if jsonld else '') + asset_tag(bare)
    return u


# Prices written into the page copy follow the visitor's currency (GBP or USD via
# Shopify Markets). Each amount maps to a sum of real product prices; see
# snippets/price.liquid. Meta tags and JSON-LD keep the GBP list price.
PRICE_OF = {'19.99': 'guide', '44.99': 'series', '59.97': 'was', '39.98': 'two',
            '14.98': 'save', '5.01': 'rest', '15': 'per', '14': 'saveover'}


def live_prices(s):
    out, skip = [], None
    for piece in re.split(r'(<[^>]+>)', s):
        if piece.startswith('<'):
            low = piece.lower()
            if low.startswith('<script') or low.startswith('<style'): skip = low[1:7].rstrip()
            elif skip and low.startswith('</' + skip): skip = None
            out.append(piece); continue
        if skip or '{%' in piece or '{{' in piece:
            out.append(piece); continue
        def rep(m):
            k = PRICE_OF.get(m.group(1))
            assert k, 'unmapped price ' + m.group(0)
            return "{%% render 'price', of: '%s' %%}" % k
        out.append(re.sub(r'£(\d+(?:\.\d\d)?)(?![\d.]*\d)', rep, piece))
    return ''.join(out)


def convert(s):
    # JSON-LD: absolute URLs, products instead of Whop
    def ld(m):
        body = re.sub(r'"(https?://[^"]+)"', lambda x: '"' + map_url(x.group(1), True) + '"', m.group(2))
        body = re.sub(r'"(%s)"' % ASSET_RE, lambda x: '"https:' + asset_tag(x.group(1)) + '"', body)
        return m.group(1) + body + m.group(3)
    s = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', ld, s, flags=re.S)

    # attributes: links, srcsets, posters, videos
    def attr(m):
        name, val = m.group(1), m.group(2)
        if name == 'srcset':
            parts = []
            for p in val.split(','):
                bits = p.strip().split(' ', 1)
                bits[0] = map_url(bits[0])
                parts.append(' '.join(bits))
            return '%s="%s"' % (name, ', '.join(parts))
        return '%s="%s"' % (name, map_url(val))
    s = re.sub(r'\b(src|srcset|href|data-href|data-video|data-poster|poster|content)="([^"]*)"', attr, s)

    # a checkout link opens in the same tab
    def same_tab(m):
        t = m.group(0)
        m2 = re.search(r"\shref=\"{% render 'buy-url', handle: '([\w-]+)'", t)
        if m2:
            t = t.replace(' target="_blank"', '').replace(' rel="noopener"', '')
            if 'data-checkout' not in t:
                t = t[:-1] + ' data-checkout="%s">' % ('44.99' if m2.group(1) == H['series'] else '19.99')
        return t
    s = re.sub(r'<a\b[^>]*>', same_tab, s)

    for a, b in TEXT: s = s.replace(a, b)
    s = live_prices(s)
    # inline JS that redirects to old pages
    s = s.replace("location.href='thank-you.html'", "location.href='/pages/free-guide-download'")
    return s


def section(body, name, settings=None, extra_schema=None, disabled=True):
    schema = {'name': name[:25], 'settings': settings or []}
    if disabled: schema['disabled_on'] = {'groups': ['header', 'footer']}
    if extra_schema: schema.update(extra_schema)
    return body.rstrip() + '\n\n{% schema %}\n' + json.dumps(schema, indent=2, ensure_ascii=False) + '\n{% endschema %}\n'


def parts_of(src):
    """head css, page body (inside <main>), scripts after the footer"""
    s = read(src)
    css = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
    head = s[:s.find('<body')]
    lds = re.findall(r'<script type="application/ld\+json">.*?</script>', head, re.S)
    m = re.search(r'<main[^>]*>(.*)</main>', s, re.S)
    body = m.group(1)
    tail = s[s.find('</footer>') + 9:]
    tail = re.sub(r'<script[^>]*src="[^"]*"[^>]*></script>', '', tail)
    tail = tail.replace('</body>', '').replace('</html>', '')
    # the lesson player lives in the layout now
    body = re.sub(r'\s*<!--[^>]*One player for every lesson[^>]*-->', '', body)
    body = re.sub(r'<dialog class="lesson".*?</dialog>', '', body, flags=re.S)
    return css, '\n'.join(lds), body, tail.strip(), s


def meta_of(s):
    g = lambda pat: (re.search(pat, s) or [None, ''])[1]
    return {
        'title': html.unescape(g(r'<title>(.*?)</title>')),
        'description': g(r'<meta name="description" content="([^"]*)"'),
        'og_title': g(r'<meta property="og:title" content="([^"]*)"'),
        'og_description': g(r'<meta property="og:description" content="([^"]*)"'),
        'og_image': g(r'<meta property="og:image" content="(?:https://metaneoacademy.com/)?([^"]*)"'),
        'og_type': g(r'<meta property="og:type" content="([^"]*)"') or 'website',
    }


def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    metas = {}

    # ---------- assets ----------
    refs = set()
    pages_used = ['index.html'] + [v[0] for v in PAGES.values()] + ['blog.html', 'blog-why-social-media-isnt-bringing-customers.html']
    for f in pages_used + ['signal.js', 'signal.css', 'features.css']:
        refs |= set(re.findall(ASSET_RE, read(f)))
    refs |= {'favicon.png', 'share-default.jpg', 'logo.webp', 'logo-364.png'}
    files_needed = sorted(r for r in refs if r.endswith(FILES))
    for r in sorted(refs):
        if r.endswith(FILES) or not os.path.exists(os.path.join(ROOT, r)): continue
        os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)
        shutil.copy(os.path.join(ROOT, r), os.path.join(OUT, 'assets', r))
    for f in ('signal.css', 'features.css'):
        write('assets/' + f, read(f))

    js = read('signal.js')
    js = js.replace("location.pathname.split('/').pop()||'index.html'", "location.pathname")
    js = js.replace('policies.html', '/pages/legal').replace('thank-you.html', '/pages/free-guide-download')
    js = js.replace("location.href='thank-you.html'", "location.href='/pages/free-guide-download'")
    js = js.replace("""/* ---- analytics: Whop click → InitiateCheckout ---- */""", """/* ---- analytics: checkout-link click → begin_checkout ----
   Shopify's own pixels (Google & YouTube, Facebook & Instagram apps) report the
   real checkout. This only fires if a gtag/fbq is on the page. */""")
    js = js.replace("""const a=e.target.closest('a[href*="whop.com/metaneo"]');if(!a)return;""",
                    """const a=e.target.closest('a[data-checkout]');if(!a)return;""")
    js = js.replace("""  const url=a.href;let value=0;
  if(url.includes('metaneoseries'))value=44.99;
  else if(url.includes('the-social-media-game-strategy')||url.includes('the-content-engine-playbook')||url.includes('the-algorithm-decoded'))value=19.99;""",
                    """  let value=parseFloat(a.getAttribute('data-checkout'))||0;""")
    assert 'whop.com' not in js and 'policies.html' not in js and 'thank-you.html' not in js, 'signal.js still points at the old site'
    write('assets/signal.js', js)

    # ---------- home: one section per block ----------
    css, lds, body, tail, src = parts_of('index.html')
    write('assets/page-home.css', css)
    metas['home'] = meta_of(src)
    chunks = re.split(r'\n(?=<!-- ══════════)', body.strip())
    names = ['hero', 'gaps', 'honest', 'inside', 'series', 'proof', 'mission', 'notfor', 'faq', 'close']
    labels = ['Hero', 'Which problem', 'The honest question', 'Look inside', 'The Series', 'Reviews',
              'Why Meta Neo exists', "Don't buy these if", 'FAQ', 'Close']
    assert len(chunks) == len(names), (len(chunks), [c[:40] for c in chunks])
    order = []
    for i, (n, label, chunk) in enumerate(zip(names, labels, chunks)):
        chunk = convert(chunk)
        if n == 'hero':
            chunk, settings = hero_settings(chunk)
        else:
            settings = None
        if i == 0: chunk = convert(lds) + '\n' + chunk                 # ItemList / FAQ JSON-LD
        if i == len(chunks) - 1: chunk += '\n' + convert(tail)         # quiz + attribution scripts
        write('sections/home-%s.liquid' % n, section(chunk, label, settings,
              {'presets': [{'name': label}]}))
        order.append(n)
    write('templates/index.json', json.dumps({
        'sections': {n: {'type': 'home-' + n, 'settings': {}} for n in order},
        'order': order}, indent=2))

    # ---------- other pages: one main section each ----------
    for key, (srcf, tpl, sec, label) in PAGES.items():
        css, lds, body, tail, src = parts_of(srcf)
        write('assets/page-%s.css' % key, css)
        metas[key] = meta_of(src)
        content = convert((lds + '\n' if lds else '') + body + ('\n' + tail if tail else ''))
        write('sections/%s.liquid' % sec, section(content, label))
        write('templates/%s.json' % tpl, json.dumps({'sections': {'main': {'type': sec, 'settings': {}}}, 'order': ['main']}, indent=2))

    # blog + article css and metas (their sections are hand-written in parts/)
    for key, srcf in (('blog', 'blog.html'), ('article', 'blog-why-social-media-isnt-bringing-customers.html')):
        css, lds, body, tail, src = parts_of(srcf)
        write('assets/page-%s.css' % key, css)
        metas[key] = meta_of(src)
    # the article body, for loading into Shopify as a blog post
    s = read('blog-why-social-media-isnt-bringing-customers.html')
    prose = re.search(r'<div class="prose">(.*?)</div>\s*<div class="endcap">', s, re.S).group(1)
    os.makedirs(os.path.join(ROOT, 'shopify', 'store'), exist_ok=True)
    open(os.path.join(ROOT, 'shopify', 'store', 'article-why-social-media-isnt-bringing-customers.html'), 'w', encoding='utf-8').write(convert(prose).strip() + '\n')

    # ---------- hand-written skeleton parts ----------
    for dp, _, fs in os.walk(PARTS):
        for f in fs:
            rel = os.path.relpath(os.path.join(dp, f), PARTS)
            write(rel, open(os.path.join(dp, f), encoding='utf-8').read())

    # lesson player, shared
    d = re.search(r'<dialog class="lesson".*?</dialog>', read('index.html'), re.S).group(0)
    write('snippets/lesson-dialog.liquid', convert(d) + '\n')

    # per-page head tags from the original pages
    write('snippets/page-meta.liquid', page_meta(metas))

    json.dump({'files_to_upload': files_needed}, open(os.path.join(ROOT, 'shopify', 'store', 'files-to-upload.json'), 'w'), indent=2)
    print('theme built:', sum(len(f) for _, _, f in os.walk(OUT)), 'files; upload to Files:', files_needed)


def hero_settings(chunk):
    """Make the hero's words editable in the theme editor (defaults = live copy)."""
    m = re.search(r'<span class="eyebrow reveal in">(.*?)</span>\s*<h1 class="reveal in">(.*?)<em class="glow">(.*?)</em></h1>\s*<p class="sub reveal in">(.*?)</p>', chunk, re.S)
    eyebrow, h1, glow, sub = m.groups()
    chunk = chunk.replace(m.group(0),
        '<span class="eyebrow reveal in">{{ section.settings.eyebrow }}</span>\n'
        '    <h1 class="reveal in">{{ section.settings.heading | newline_to_br }}<em class="glow">{{ section.settings.heading_glow }}</em></h1>\n'
        '    <p class="sub reveal in">{{ section.settings.subheading }}</p>')
    cta = re.search(r'(data-cta="hero"[^>]*>)(.*?)(</a>)', chunk)
    price = "{% assign series = all_products['meta-neo-series'] %}<b>{% if series.id %}{{ series.price | money }}{% else %}£44.99{% endif %}</b>"
    if '£' in cta.group(2):   # a buy button: the price follows the label
        chunk = chunk.replace(cta.group(0), cta.group(1) + '{{ section.settings.cta_label }} — ' + price + ' →' + cta.group(3))
    else:
        chunk = chunk.replace(cta.group(0), cta.group(1) + '{{ section.settings.cta_label }} →' + cta.group(3))
    settings = [
        {'type': 'text', 'id': 'eyebrow', 'label': 'Small line above the heading', 'default': html.unescape(eyebrow)},
        {'type': 'textarea', 'id': 'heading', 'label': 'Heading', 'info': 'A new line here is a line break on the page.', 'default': html.unescape(h1.replace('<br>', '\n'))},
        {'type': 'text', 'id': 'heading_glow', 'label': 'Glowing line under the heading', 'default': html.unescape(glow)},
        {'type': 'textarea', 'id': 'subheading', 'label': 'Paragraph', 'default': html.unescape(sub)},
        {'type': 'text', 'id': 'cta_label', 'label': 'Main button text', 'default': html.unescape(re.sub(r'<[^>]+>', '', cta.group(2)).split(' — ')[0].replace('→', '').strip())},
    ]
    return chunk, settings


def page_meta(metas):
    out = ['{%- comment -%} Title, description and share tags carried over from the static site. Each key is set by snippets/page-key. {%- endcomment -%}',
           '{%- liquid', '  assign m_title = page_title', '  assign m_desc = page_description',
           '  assign m_og_title = page_title', '  assign m_og_desc = page_description',
           "  assign m_img = 'share-default.jpg'", '  case page_key']
    for k, m in metas.items():
        out.append("    when '%s'" % k)
        if k not in ('article',):
            out.append("      assign m_title = %s" % json.dumps(m['title'], ensure_ascii=False))
            if m['description']: out.append("      assign m_desc = %s" % json.dumps(html.unescape(m['description']), ensure_ascii=False))
            if m['og_title']: out.append("      assign m_og_title = %s" % json.dumps(html.unescape(m['og_title']), ensure_ascii=False))
            if m['og_description']: out.append("      assign m_og_desc = %s" % json.dumps(html.unescape(m['og_description']), ensure_ascii=False))
        if m['og_image'] and not m['og_image'].startswith('http'): out.append("      assign m_img = '%s'" % m['og_image'])
    out += ['  endcase', '  if m_og_title == blank', '    assign m_og_title = m_title', '  endif', '-%}',
            '<title>{{ m_title }}</title>',
            '{%- if m_desc != blank %}<meta name="description" content="{{ m_desc | escape }}">{% endif %}',
            '<meta property="og:type" content="{% if template.name == \'article\' %}article{% else %}website{% endif %}">',
            '<meta property="og:url" content="{{ canonical_url }}">',
            '<meta property="og:site_name" content="Meta Neo Academy">',
            '<meta property="og:title" content="{{ m_og_title | escape }}">',
            '<meta property="og:description" content="{{ m_og_desc | default: m_desc | escape }}">',
            '<meta property="og:image" content="https:{{ m_img | asset_url }}">',
            '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
            '<meta property="og:image:alt" content="Meta Neo Academy">',
            '<meta name="twitter:card" content="summary_large_image">',
            '<meta name="twitter:title" content="{{ m_og_title | escape }}">',
            '<meta name="twitter:description" content="{{ m_og_desc | default: m_desc | escape }}">',
            '<meta name="twitter:image" content="https:{{ m_img | asset_url }}">',
            '<link rel="canonical" href="{{ canonical_url }}">']
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    main()
