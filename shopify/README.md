# Shopify theme for metaneoacademy.com

`theme/` is a Shopify Online Store 2.0 theme on the layout of Shopify's Skeleton theme. It is
**built** from the static site in the repo root, so the static pages stay the source of truth
until launch:

```bash
python3 shopify/build_theme.py
```

- `build_theme.py` converts each page: its `<style>` becomes `assets/page-<key>.css` (loaded
  between `signal.css` and `features.css`, the same cascade as the site), its `<main>` becomes a
  section, `.html` links become Shopify URLs, Whop buy links become checkout links
  (`snippets/buy-url`), images become theme assets, and videos and PDFs come from Content → Files.
  The home page becomes ten sections; the hero's words are editable in the theme editor.
- `parts/` is the hand-written Liquid: layout, header and footer groups, snippets, blocks, and the
  standard templates the static site never had (default product, collection, cart, search, page,
  blog, article, password, gift card).
- `store/` holds the product import, redirects, the article body and the Series image.
- `SETUP.md` is the step-by-step store setup.

The paid guide PDFs are never read or copied here. They go into the Digital Downloads app.
The Pages deploy removes this folder, so none of it is served on the current site.
