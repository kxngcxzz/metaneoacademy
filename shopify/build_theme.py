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
     'engine': 'the-content-engine-playbook', 'strategy': 'the-social-media-game-strategy',
     'animation': 'the-ai-animation-method'}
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
    'blog-hundred-thousand-views-no-money.html': '/blogs/articles/hundred-thousand-views-no-money',
    'blog-first-few-seconds-after-you-post.html': '/blogs/articles/first-few-seconds-after-you-post',
    'blog-3-gap-framework.html': '/blogs/articles/why-social-media-isnt-bringing-customers',
    'book.html': '/products/' + H['algorithm'], 'book-content-engine.html': '/products/' + H['engine'],
    'book-game-strategy.html': '/products/' + H['strategy'], 'book-ai-animation.html': '/products/' + H['animation'],
    'order-confirmation.html': '/',
    'guides.html': '/', 'discovery.html': '/', '404.html': '/',
}
# articles: page -> its share picture, which has the logo on it. The last part of the address is the same on both sites.
ARTICLES = {
    'blog-hundred-thousand-views-no-money.html': 'share-article-till.jpg',
    'blog-first-few-seconds-after-you-post.html': 'share-article-seconds.jpg',
    'blog-why-social-media-isnt-bringing-customers.html': 'share-article-customers.jpg',
}
FILES = ('.mp4', '.pdf')            # served from Shopify Files (Content > Files)
FILE_PREFIXES = ('reel-', 'voiced-', 'book3d-', 'hero-feed-', 'galaxy-', 'share-ai-', 'inside-ani-', 'inside-free-', 'bridge-', 'steps-', 'shop-', 'seconds-', 'till-', 'share-article-', 'page-gs-', 'page-ce-', 'page-alg-',
                 'cover-attention', 'share-attention')   # images also served from Files


def in_files(name):
    return name.endswith(FILES) or os.path.basename(name).startswith(FILE_PREFIXES)
ASSET_RE = r'[\w.-]+\.(?:webp|png|jpe?g|svg|gif|mp4|pdf)'

# key -> (source page, template file, section name, label)
PAGES = {
    'library':  ('ebooks.html', 'collection.guides', 'main-library', 'All databases'),
    'mission':  ('mission.html', 'page.mission', 'main-mission', 'Mission'),
    'legal':    ('policies.html', 'page.legal', 'main-legal', 'Legal'),
    'free':     ('free.html', 'page.free-guide', 'main-free-guide', 'Free database'),
    'download': ('thank-you.html', 'page.free-guide-download', 'main-free-download', 'Free database download'),
    'notfound': ('404.html', '404', 'main-404', '404'),
    'algorithm': ('book.html', 'product.algorithm', 'main-book-algorithm', 'Book: Algorithm'),
    'strategy': ('book-game-strategy.html', 'product.game-strategy', 'main-book-strategy', 'Book: Game Strategy'),
    'engine':   ('book-content-engine.html', 'product.content-engine', 'main-book-engine', 'Book: Content Engine'),
    'animation': ('book-ai-animation.html', 'product.ai-animation', 'main-book-animation', 'Book: AI Animation'),
}
# copy that named Whop as the checkout
TEXT = [
    ('Secure checkout on Whop', 'Secure checkout by Shopify'),
    ('Secure checkout via Whop', 'Secure checkout by Shopify'),
    ('Why do I pay through Whop?', 'How do checkout and delivery work?'),
    ('Whop handles the payment, the VAT and the file delivery, and keeps your databases in one library so you can download them again on any device. This site never sees your card details. The reviews on this page are from verified buyers on Whop.',
     'Checkout is run by Shopify, so this site never sees your card details. As soon as your payment goes through, we email you a download link. If you can’t see it, check your spam or junk folder. Save your files when you get them, because the link doesn’t last forever. The reviews on this page are from verified buyers on Whop, where our social media databases were first sold.'),
    ('open your Whop orders or message', 'email hello@metaneoacademy.com or message'),
    ('target="_blank" rel="noopener">your Whop orders</a>', '>email us</a>'),
    ('open <a href="mailto:', '<a href="mailto:'),
    ('<li><strong>Whop Pixel</strong>: connects a visit to this site with a purchase on Whop, so we can tell which pages lead to sales.</li>', ''),
    ('Whop click. We do NOT repeat', 'checkout-link click. We do NOT repeat'),
    # legal page: processor swap only; the owner reviews the rest
    ('processed securely by Whop', 'processed securely by Shopify'),
    ('Last updated: November 2026', 'Last updated: December 2026'),  # Shopify and Pendora named below
    ('Whop (payments and product delivery)', 'Shopify (payments), Pendora Downloads (product delivery)'),
    ('Shopify (payments), Pendora Downloads (product delivery), Mailchimp (email list)', 'Shopify (payments and email list, with hCaptcha to stop spam sign-ups), Pendora Downloads (product delivery)'),
    ('Google Analytics, Meta and Whop (analytics and advertising, only with consent)', 'Google Analytics and Meta (analytics and advertising, only with consent)'),
    ('Google, Meta and Whop for analytics and advertising', 'Google and Meta for analytics and advertising'),
    ('share data with Google, Meta and Whop respectively', 'share data with Google and Meta respectively'),
]

# The Legal page has to say what THIS shop really stores and loads. The static site had its own
# cookie banner, Google Analytics and the Meta Pixel; the store has Shopify's banner and neither
# of those. If the Google or Facebook app is ever added in Shopify, change the last line of
# "What is used if you accept". Every line below must be found, or the build stops.
LEGAL = [
    ('analytics about how visitors use our website, collected only with your consent',
     'how visitors use our website. Analytics cookies are only used with your consent'),
    ('<li><strong>Name</strong>: when you complete a contact or booking form</li>',
     '<li><strong>Name and billing details</strong>: when you buy from us or send us a message</li>'),
    ('Shopify (payments and email list, with hCaptcha to stop spam sign-ups), Pendora Downloads (product delivery), Google Analytics and Meta (analytics and advertising, only with consent).</p>',
     'Shopify (our shop, payments and email list, with hCaptcha to stop spam sign-ups, and analytics and advertising only with your consent) and Pendora Downloads (product delivery).</p><p>Shopify also keeps a longer <a href="/policies/privacy-policy">privacy notice for the shop</a>, which covers everything it handles for us.</p>'),
    ('<strong>Analytics data</strong>: retained by Google Analytics for 14 months, and only collected if you accepted cookies',
     '<strong>Analytics data</strong>: held by Shopify for as long as its own rules allow, and cookies are only used for it if you accepted them'),
    ('Our processors are Shopify (payments and email list, with hCaptcha to stop spam sign-ups), Pendora Downloads (product delivery), and, only with your consent, Google and Meta for analytics and advertising. Some of these transfer',
     'Our processors are Shopify (our shop, payments and email list, with hCaptcha to stop spam sign-ups, and analytics and advertising only with your consent) and Pendora Downloads (product delivery). They may transfer'),
    ('Effective date: November 2026', 'Effective date: December 2026'),
    ('<h3>Nothing is set until you accept</h3><p>When you first arrive you are asked to accept or reject non-essential cookies. Rejecting takes one click, exactly like accepting. If you reject, or if you simply ignore the choice, no analytics or advertising script is loaded at all.</p>',
     '<h3>You choose first</h3><p>In the UK, and anywhere else the law asks for it, you are asked to accept or decline non-essential cookies when you first arrive. Declining takes one click, exactly like accepting. If you decline, or simply ignore the choice, analytics and advertising cookies are not set. Shopify may still record basic visit information without cookies, to run and protect the shop.</p>'),
    ('<h3>What loads if you accept</h3><ul><li><strong>Google Analytics 4</strong>: how many people visit, which pages they read, and how they found us. Used to improve the site.</li><li><strong>Meta Pixel</strong>: measures whether our Instagram and Facebook advertising works, and allows us to show ads to people who have visited.</li></ul><p>These set cookies in your browser and share data with Google and Meta respectively, who act as our processors. They may transfer data outside the UK under their own safeguards.</p>',
     '<h3>What is used if you accept</h3><ul><li><strong>Shopify analytics</strong>: how many people visit, which pages they read, how they found us, and which pages lead to sales. Used to improve the site.</li><li><strong>Shopify marketing</strong>: helps show and measure adverts.</li></ul><p>Shopify runs our shop and may transfer data outside the UK under its own safeguards. We do not use Google Analytics or the Meta Pixel on this site at the moment. If we add them, they will follow the same choice and we will list them here.</p>'),
    ('<p>Two things are stored on your device regardless, because the site cannot work correctly without them, and neither tracks you: your cookie choice itself, so you are not asked again on every page; and a record that an order confirmation has already been counted, so refreshing that page does not report a second sale.</p>',
     '<p>A few things are stored on your device whatever you choose, because the shop cannot work without them: what is in your basket, your country and currency, what Shopify needs to keep the shop secure, and your cookie choice, so you are not asked again on every page.</p>'),
    ('<br>PLATFORM: <a href="https://whop.com/metaneo" target="_blank" rel="noopener">whop.com/metaneo</a>', ''),
]


def legal(s):
    for a, c in LEGAL:
        assert s.count(a) == 1, 'legal page: %d of: %s' % (s.count(a), a[:80])
        s = s.replace(a, c)
    return s


# The AI Animation Method is sold only in this store, so the static site shows
# "Get notified" where the store shows a Buy button. Each line must be found.
ANIMATION = 'The AI Animation Method'
ONLY_HERE = [
    ('Out soon, when our new shop opens. Leave your email and we’ll tell you.', 'Secure checkout by Shopify. Instant download.'),
    ('First one out soon, more loading', 'One out now, more loading'),
    ('How to make videos without filming. Out soon.', 'How to make videos without filming.'),
    ('is £39.99, out soon.', 'is £39.99.'),
    ('<b>£39.99</b> · Out soon', '<b>£39.99</b> · One-time payment'),
    ('· <b>Out soon</b>', '· <b>Out now</b>'),
]
seen_here = set()


def sell_animation(s):
    def buy(m):
        cls, cta = m.group(1), m.group(2)
        return ('<a href="{%% render \'buy-url\', handle: \'%s\' %%}" class="%s" data-sku="animation" data-cta="%s">%s</a>'
                % (H['animation'], cls, cta, 'Buy now' if 'ani-btn' in cls else 'Buy the database'))
    s = re.sub(r'<button type="button" class="([^"]*)" data-notify="%s" data-cta="([^"]*)">Get notified</button>' % ANIMATION, buy, s)
    for a, c in ONLY_HERE:
        if a in s:
            seen_here.add(a); s = s.replace(a, c)
    s = re.sub(r'<script type="application/ld\+json">\s*\{[^<]*"@type": "Book"[^<]*</script>',
               '<script type="application/ld+json">{{ product | structured_data }}</script>', s)
    assert 'data-notify="%s"' % ANIMATION not in s, 'a Get notified button for a guide this store sells'
    return s


def read(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def write(p, s):
    p = os.path.join(OUT, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)


def asset_tag(name):
    f = 'file_url' if in_files(name) else 'asset_url'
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
            '14.98': 'save', '5.01': 'rest', '15': 'per', '14': 'saveover', '39.99': 'animation'}

# what other companies charge stays as written: Claude, about £20 a month, or
# about £25 with an AI voice
NOT_OURS = {'20', '25'}


def live_prices(s):
    out = []
    # a script or style is one piece: a "<" inside a script must not be read as a tag
    for piece in re.split(r'(<(?:script|style)\b.*?</(?:script|style)>|<[^>]+>)', s, flags=re.S | re.I):
        if piece.startswith('<'):
            out.append(piece); continue
        if '{%' in piece or '{{' in piece:
            out.append(piece); continue
        def rep(m):
            if m.group(1) in NOT_OURS: return m.group(0)
            k = PRICE_OF.get(m.group(1))
            assert k, 'unmapped price ' + m.group(0)
            return "{%% render 'price', of: '%s' %%}" % k
        out.append(re.sub(r'£(\d+(?:\.\d\d)?)(?![\d.]*\d)(?!,\d)', rep, piece))
    return ''.join(out)


forms_done = set()


def shopify_forms(s):
    """The static site's email forms become Shopify's own: the address goes into the store's
    customer list as an email subscriber, and Shopify then opens the download page."""
    def form(m):
        cls, cta, inner = m.group(1), m.group(2) or 'free-home', m.group(3)
        inner = re.sub(r'\s*<div aria-hidden="true"[^>]*><input type="text" name="b_[^>]*></div>', '', inner)
        inner, n = re.subn(r'name="EMAIL"', 'name="contact[email]"', inner)
        assert n == 1, 'no email box in the %s form' % cta
        forms_done.add(cta)
        return ("{%%- form 'customer', id: '%s', class: '%s', data-capture: 'true', data-cta: '%s', return_to: '/pages/free-guide-download' -%%}"
                '<input type="hidden" name="contact[tags]" value="Free database">%s{%%- endform -%%}' % (cta, cls, cta, inner))
    s = re.sub(r'<form class="([^"]*)" data-capture(?: data-cta="([^"]*)")? action="https://github\.us9\.list-manage[^>]*>(.*?)</form>', form, s, flags=re.S)
    s = re.sub(r'\s*<iframe name="mn-mc".*?</iframe>', '', s, flags=re.S)
    # download page: a second chance to save the email if the spam check stopped the first
    return re.sub(r'(<section class="eb-hero ty-hero".*?</section>\n)', lambda m: m.group(1) + "{%- render 'signup-again' -%}\n", s, count=1, flags=re.S)


def convert(s, prices=True):
    s = sell_animation(s)
    s = shopify_forms(s)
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
    s = re.sub(r'\b(src|srcset|href|data-href|data-video|data-preview|data-poster|data-atlas|data-atlas-s|poster|content)="([^"]*)"', attr, s)

    # a checkout link opens in the same tab
    def same_tab(m):
        t = m.group(0)
        m2 = re.search(r"\shref=\"{% render 'buy-url', handle: '([\w-]+)'", t)
        if m2:
            t = t.replace(' target="_blank"', '').replace(' rel="noopener"', '')
            if 'data-checkout' not in t:
                t = t[:-1] + ' data-checkout="%s">' % {H['series']: '44.99', H['animation']: '39.99'}.get(m2.group(1), '19.99')
        return t
    s = re.sub(r'<a\b[^>]*>', same_tab, s)

    for a, b in TEXT: s = s.replace(a, b)
    if prices: s = live_prices(s)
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
    m = max(re.finditer(r'<style>(.*?)</style>', s, re.S), key=lambda x: len(x.group(1)), default=None)   # the page's own styles
    css = m.group(1) if m else '/* This page is styled by signal.css and features.css. */\n'
    head = s[:s.find('<body')]
    lds = re.findall(r'<script type="application/ld\+json">.*?</script>', head, re.S)
    m = re.search(r'<main[^>]*>(.*)</main>', s, re.S)
    body = m.group(1)
    tail = s[s.find('</footer>') + 9:]
    tail = re.sub(r'<script[^>]*src="[^"]*"[^>]*></script>', '', tail)
    tail = tail.replace('</body>', '').replace('</html>', '')
    # the lesson player lives in the layout now
    def no_player(t):
        t = re.sub(r'\s*<!--[^>]*One player for every lesson[^>]*-->', '', t)
        return re.sub(r'<dialog class="lesson".*?</dialog>', '', t, flags=re.S)
    body, tail = no_player(body), no_player(tail)
    return css, '\n'.join(lds), body, tail.strip(), s


def meta_of(s):
    g = lambda pat: (re.search(pat, s) or [None, ''])[1]
    return {
        'title': html.unescape(g(r'<title>(.*?)</title>')),
        'description': g(r'<meta name="description" content="([^"]*)"'),
        'og_title': g(r'<meta property="og:title" content="([^"]*)"'),
        'og_description': g(r'<meta property="og:description" content="([^"]*)"'),
        'og_image': g(r'<meta property="og:image" content="(?:https://metaneoacademy.com/)?([^"]*)"'),
        'robots': g(r'<meta name="robots" content="([^"]*)"'),
        'og_type': g(r'<meta property="og:type" content="([^"]*)"') or 'website',
    }


def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    metas = {}

    # ---------- assets ----------
    refs = set()
    pages_used = ['index.html'] + [v[0] for v in PAGES.values()]      # an article's own picture is set on the article in Shopify
    for f in pages_used + ['signal.js', 'signal.css', 'features.css']:
        refs |= set(re.findall(ASSET_RE, read(f)))
    refs |= {'shop-lights.webp', 'seconds-lights.webp', 'till-lights.webp', *ARTICLES.values()}
    refs |= {'share-default.jpg', 'logo.webp', 'logo-364.png'}
    refs.discard('favicon.png')                                               # the store's tab icon is meta-neo-icon.png in Shopify Files
    files_needed = sorted(r for r in refs if in_files(r))
    for r in sorted(refs):
        if in_files(r) or not os.path.exists(os.path.join(ROOT, r)): continue
        os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)
        shutil.copy(os.path.join(ROOT, r), os.path.join(OUT, 'assets', r))
    for f in ('signal.css', 'features.css'):
        write('assets/' + f, read(f))

    js = read('signal.js')
    js = js.replace("location.pathname.split('/').pop()||'index.html'", "location.pathname")
    js = js.replace('policies.html', '/pages/legal').replace('thank-you.html', '/pages/free-guide-download')
    js = js.replace("location.href='thank-you.html'", "location.href='/pages/free-guide-download'")
    js = js.replace('href="free.html"', 'href="/pages/free-guide"')
    # clicks on Buy buttons are handled, and reported, by assets/basket.js
    js, n = re.subn(r"/\* ---- analytics: Whop click.*?\n\}\);\n", '', js, flags=re.S)
    assert n == 1, 'analytics block not found in signal.js'
    # email sign-ups go to Shopify: see assets/signup.js and snippets/notify-dialog.liquid
    js, n = re.subn(r"/\* ---- email capture.*?(?=/\* ---- meter fill on view)", '', js, flags=re.S)
    assert n == 1, 'email block not found in signal.js'
    assert 'whop.com' not in js and 'policies.html' not in js and 'thank-you.html' not in js, 'signal.js still points at the old site'
    write('assets/signal.js', js)
    write('assets/galaxy.js', read('galaxy.js'))

    # ---------- home: one section per block ----------
    css, lds, body, tail, src = parts_of('index.html')
    write('assets/page-home.css', css)
    metas['home'] = meta_of(src)
    chunks = re.split(r'\n(?=<!-- ══════════)', body.strip())
    names = ['hero', 'subjects', 'gaps', 'inside', 'series', 'ai', 'proof', 'notfor', 'faq', 'free', 'close']
    labels = ['Hero', 'Subjects', 'Social media databases', 'Look inside', 'The Series', 'AI databases', 'Reviews', "Don't buy these if", 'FAQ',
              'Free database', 'Close']
    assert len(chunks) == len(names), (len(chunks), [c[:40] for c in chunks])
    order = []
    for i, (n, label, chunk) in enumerate(zip(names, labels, chunks)):
        chunk = convert(chunk)
        if n == 'hero':
            chunk, settings = hero_settings(chunk)
            chunk += "\n<script src=\"{{ 'galaxy.js' | asset_url }}\" defer onerror=\"" + re.search(r'galaxy\.js" onerror="([^"]*)"', read('index.html')).group(1) + "\"></script>"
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
        if key == 'legal': content = legal(content)
        write('sections/%s.liquid' % sec, section(content, label))
        write('templates/%s.json' % tpl, json.dumps({'sections': {'main': {'type': sec, 'settings': {}}}, 'order': ['main']}, indent=2))

    # blog + article css and metas (their sections are hand-written in parts/)
    css, lds, body, tail, src = parts_of('blog.html')
    write('assets/page-blog.css', css)
    metas['blog'] = meta_of(src)
    write('assets/page-article.css', read('article.css'))
    metas['article'] = {}
    # each article's body, for loading into Shopify as a blog post
    os.makedirs(os.path.join(ROOT, 'shopify', 'store'), exist_ok=True)
    for srcf in ARTICLES:
        prose = re.search(r'<div class="prose">(.*?)</div>\s*<aside class="ar-free', read(srcf), re.S).group(1)
        prose = re.sub(r'\n\s*', '\n', prose)
        # a blog post can't run the price snippet, so an article may use example amounts but never one of ours
        ours = [a for a in re.findall(r'£(\d+(?:\.\d\d)?)', prose) if a in PRICE_OF]
        assert not ours, ('our own price written into an article', srcf, ours)
        name = 'article-%s.html' % URLS[srcf].rsplit('/', 1)[1]
        open(os.path.join(ROOT, 'shopify', 'store', name), 'w', encoding='utf-8').write(convert(prose, prices=False).strip() + '\n')

    # ---------- hand-written skeleton parts ----------
    for dp, _, fs in os.walk(PARTS):
        for f in fs:
            rel = os.path.relpath(os.path.join(dp, f), PARTS)
            write(rel, open(os.path.join(dp, f), encoding='utf-8').read())

    missing = [a for a, _ in ONLY_HERE if a not in seen_here]
    assert not missing, ('store wording not found on the pages', missing)

    # lesson player, shared
    d = re.search(r'<dialog class="lesson".*?</dialog>', read('index.html'), re.S).group(0)
    write('snippets/lesson-dialog.liquid', convert(d) + '\n')

    # per-page head tags from the original pages
    write('snippets/page-meta.liquid', page_meta(metas))

    json.dump({'files_to_upload': files_needed}, open(os.path.join(ROOT, 'shopify', 'store', 'files-to-upload.json'), 'w'), indent=2)
    assert forms_done == {'free-hero', 'free-card', 'card-free', 'ebooks-free', 'free-home'}, forms_done
    for d, _, fs in os.walk(OUT):      # nothing in the store may still send people to Mailchimp
        for x in fs:
            if x.endswith(('.liquid', '.js', '.json')):
                t = open(os.path.join(d, x), encoding='utf-8').read().lower()
                assert not re.search('list-manage|mailchimp|mn-mc', t), 'Mailchimp left in ' + x
    print('theme built:', sum(len(f) for _, _, f in os.walk(OUT)), 'files; upload to Files:', files_needed)


def hero_settings(chunk):
    """Make the hero's words editable in the theme editor (defaults = live copy)."""
    m = re.search(r'<h1 class="bh-mark reveal in">(.*?)</h1>\s*<p class="sub reveal in">(.*?) ?<span class="bh-hot">(.*?)</span>\.</p>', chunk, re.S)
    mark, sub, hot = m.groups()
    chunk = chunk.replace(m.group(0),
        '<h1 class="bh-mark reveal in">{{ section.settings.wordmark }}</h1>\n'
        '    <p class="sub reveal in">{{ section.settings.subheading | newline_to_br }} <span class="bh-hot">{{ section.settings.highlight }}</span>.</p>')
    cta = re.search(r'(data-cta="hero"[^>]*>(?:<svg.*?</svg>)?)(.*?)(</a>)', chunk)
    price = "{% assign series = all_products['meta-neo-series'] %}<b>{% if series.id %}{{ series.price | money }}{% else %}£44.99{% endif %}</b>"
    if '£' in cta.group(2):   # a buy button: the price follows the label
        chunk = chunk.replace(cta.group(0), cta.group(1) + '{{ section.settings.cta_label }} ' + price + cta.group(3))
    else:
        chunk = chunk.replace(cta.group(0), cta.group(1) + '{{ section.settings.cta_label }}' + cta.group(3))
    settings = [
        {'type': 'text', 'id': 'wordmark', 'label': 'Big name', 'default': html.unescape(mark)},
        {'type': 'textarea', 'id': 'subheading', 'label': 'Sentence under the name', 'default': html.unescape(sub).replace('<br>', '\n')},
        {'type': 'text', 'id': 'highlight', 'label': 'Last words, in colour', 'default': html.unescape(hot)},
        {'type': 'text', 'id': 'cta_label', 'label': 'Main button text', 'default': html.unescape(re.sub(r'<[^>]+>', '', cta.group(2)).split('£')[0].strip())},
    ]
    return chunk, settings


def page_meta(metas):
    out = ['{%- comment -%} Title, description and share tags carried over from the static site. Each key is set by snippets/page-key. {%- endcomment -%}',
           '{%- liquid', '  assign m_title = page_title', '  assign m_desc = page_description',
           '  assign m_og_title = page_title', '  assign m_og_desc = page_description',
           "  assign m_img = 'share-default.jpg'", '  case page_key']
    for k, m in metas.items():
        out.append("    when '%s'" % k)
        if m.get('robots'): out.append("      assign m_robots = '%s'" % m['robots'])
        if k != 'article':
            out.append("      assign m_title = %s" % json.dumps(m['title'], ensure_ascii=False))
            if m['description']: out.append("      assign m_desc = %s" % json.dumps(html.unescape(m['description']), ensure_ascii=False))
            if m['og_title']: out.append("      assign m_og_title = %s" % json.dumps(html.unescape(m['og_title']), ensure_ascii=False))
            if m['og_description']: out.append("      assign m_og_desc = %s" % json.dumps(html.unescape(m['og_description']), ensure_ascii=False))
        if k != 'article' and m['og_image'] and not m['og_image'].startswith('http'): out.append("      assign m_img = '%s'" % m['og_image'])
    # Shopify pages with nothing on them for a visitor from a search
    out += ['  endcase', "  if template.name == 'search' or template.name == 'cart'", "    assign m_robots = 'noindex, follow'", '  endif',
            "  if template.name == 'collection' and collection.handle == 'frontpage'", "    assign m_robots = 'noindex, follow'", '  endif',
            "  if template.name == 'blog' and blog.articles_count == 0", "    assign m_robots = 'noindex, follow'", '  endif',
            '  if m_og_title == blank', '    assign m_og_title = m_title', '  endif',
            # newer share pictures are in Content > Files, the first ones are theme assets
            '  assign m_src = m_img | asset_url', "  if m_img contains 'share-ai-' or m_img contains 'share-attention'", '    assign m_src = m_img | file_url', '  endif',
            # an article shares its own picture; ours have a version with the logo on it
            '  if article.image', '    assign m_src = article.image | image_url: width: 1200, height: 630, crop: \'center\'',
            '    case article.handle',
            *[x for f, pic in ARTICLES.items() for x in ("      when '%s'" % URLS[f].rsplit('/', 1)[1], "        assign m_src = '%s' | file_url" % pic)],
            '    endcase', '  endif', '-%}',
            '<title>{{ m_title }}</title>',
            '{%- if m_desc != blank %}<meta name="description" content="{{ m_desc | escape }}">{% endif %}',
            '{%- if m_robots %}<meta name="robots" content="{{ m_robots }}">{% endif %}',
            '<meta property="og:type" content="{% if template.name == \'article\' %}article{% else %}website{% endif %}">',
            '<meta property="og:url" content="{{ canonical_url }}">',
            '<meta property="og:site_name" content="Meta Neo Academy">',
            '<meta property="og:title" content="{{ m_og_title | escape }}">',
            '<meta property="og:description" content="{{ m_og_desc | default: m_desc | escape }}">',
            '<meta property="og:image" content="https:{{ m_src }}">',
            '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
            '<meta property="og:image:alt" content="Meta Neo Academy">',
            '<meta name="twitter:card" content="summary_large_image">',
            '<meta name="twitter:title" content="{{ m_og_title | escape }}">',
            '<meta name="twitter:description" content="{{ m_og_desc | default: m_desc | escape }}">',
            '<meta name="twitter:image" content="https:{{ m_src }}">',
            '<link rel="canonical" href="{{ canonical_url }}">']
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    main()
