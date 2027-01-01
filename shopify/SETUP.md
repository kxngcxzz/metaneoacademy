# Meta Neo Academy on Shopify: setup steps

Do these in order. Each step says where to click in Shopify.

## 1. Create the store
Start a Shopify trial for Meta Neo Academy. You can build and preview everything on the
trial; pick a plan before you take real orders.

## 2. Upload the theme
**Online Store → Themes → Add theme → Upload zip file** → choose
`meta-neo-academy-theme.zip`. Leave it unpublished for now. Click **Customize** to look around.

## 3. Upload the videos and free PDFs
**Done on 28 December 2026: all 31 videos and both PDFs are in the store.** To add or replace one:
**Content → Files → Upload files**, and upload these from the website folder, keeping their
names exactly (the theme finds them by name):

- `voiced-players.mp4`, `voiced-engine.mp4`, `voiced-after-post.mp4` (the three lessons with a voiceover)
- `lesson-alg-ch03.mp4`, `lesson-alg-ch10.mp4`
- `lesson-ce-ch01.mp4`, `lesson-ce-ch03.mp4`
- `lesson-gs-ch03.mp4`
- `reel-camera.mp4`, `reel-automation.mp4`, `reel-agent.mp4`, `reel-chip.mp4`
- the seven silent previews: `reel-camera-peek.mp4`, `reel-automation-peek.mp4`, `reel-agent-peek.mp4`, `reel-chip-peek.mp4`,
  `voiced-players-peek.mp4`, `voiced-engine-peek.mp4`, `voiced-after-post-peek.mp4`
- no longer used since the social media book pages went back to still pages (kept in the store, nothing links to them): `voiced-players-1-peek.mp4` to `-4-peek.mp4`,
  `voiced-engine-1-peek.mp4` to `-4-peek.mp4`, `voiced-after-post-1-peek.mp4` to `-4-peek.mp4`
- the still pictures that go with them (already uploaded to the store): `reel-*.webp`, `voiced-*.webp`, and the book pages `page-gs-*`, `page-ce-*`, `page-alg-*`
- `attention-to-income-2027.pdf` (the free database, Attention to Income), plus its pictures: `book3d-attention-*`, `cover-attention-*`, `share-attention.jpg`, `inside-free-2027-*`
- `social-media-monetisation-2026.pdf` (last year's edition; kept so links people already have still work)
- `meta-neo-icon.png`, the browser tab icon (already uploaded; it's the website's `favicon.png` under a new name)
- `3-gap-diagnostic.pdf` (dropped as a download in December 2026; kept only so links in old emails work)

The paid guide PDFs do **not** go here. Files in this area are public.

Shopify refuses video uploads on a trial store. This store is on the Basic plan now, so they work.

## Pounds and dollars
The store has a United States market that charges in US dollars (**Settings → Markets**). The
header shows a £ / $ switch, and every price on the site follows it, worked out from the
product prices. Dollar prices are converted at Shopify's exchange rate and rounded. To set exact
dollar prices instead (for example $24.99), open the United States market and set its prices.
Selling in dollars needs Shopify Payments turned on (step 10).

## 4. Import the products
**Products → Import** → upload `store/products.csv`. It creates the Series (£44.99, shown
against £59.97) and the three guides (£19.99 each), marked as not needing shipping.
Do this before the domain moves: the cover images are read from metaneoacademy.com at import.

Then give the guides their own page design. Open each product, and in **Theme template**
on the right choose:

| Product | Theme template |
| --- | --- |
| The Algorithm Decoded | `algorithm` |
| The Social Media Game Strategy | `game-strategy` |
| The Content Engine Playbook | `content-engine` |
| The AI Animation Method | `ai-animation` |

The Series keeps the default template. (Templates only appear once the theme is published, or
set them right after step 9.)

## 5. Deliver the PDFs: Pendora Downloads
The store uses the **Pendora Downloads** app (Apps → Pendora Downloads). Use only one delivery app,
or buyers can get two emails. Attach:

- each guide: its PDF
- The AI Animation Method: three files, the PDF (the copy with clickable contents), the AI Animation Starter Pack zip and the AI Animation Maker skill
- the Series: the three guide PDFs, Attention to Income, and the Creator Bonus Pack files

The store says buyers get a download link on the order confirmation page and by email, so check
both with a test order. The privacy policy names Pendora; change it there if the app changes.
The site does not promise free updates to guides (removed December 2026).

## 6. The guides collection
**Products → Collections → Create collection**: title `Databases`, type **Automated**, condition
"Product tag is equal to guide" **or** "bundle" (or add the five products by hand).
Check the URL handle is `guides`, then choose Theme template **guides**. This is the library page
(the old ebooks.html), at `/collections/guides`.

## 7. Pages
**Online Store → Pages → Add page** for each. The handle (in *Search engine listing*) and template
must match:

| Title | Handle | Theme template |
| --- | --- | --- |
| Mission | `mission` | `mission` |
| Legal | `legal` | `legal` |
| Free database | `free-guide` | `free-guide` |
| Your free database | `free-guide-download` | `free-guide-download` |

The page text comes from the theme, so the content box can stay empty.
**Read the Legal page before launch.** I swapped Whop for Shopify as the payment processor and
removed the Whop pixel, but the cookie section still describes the old cookie banner, and
Shopify now runs checkout and the cookie banner (step 11).

## 8. Articles
**Online Store → Blog posts → Manage blogs → Add blog**: title `Articles`, handle `articles`.
Then **Add blog post**: title "Why your social media isn’t bringing in customers", handle
`why-social-media-isnt-bringing-customers`, blog Articles, tag `Getting customers`. Paste the body
from `store/article-why-social-media-isnt-bringing-customers.html` using the editor's
**Show HTML** button (`<>`). Set the date to 19 December 2026 and put the card text in *Excerpt*:
"Three things decide whether your posts bring anyone in, and almost nobody is stuck on all
three. Here is how to work out which one is costing you, and why the order you fix them in matters."

The picture at the top of an article is the post's **Featured image** (16:9, about 2000 pixels wide, dark on the
left so the title reads). The first article uses `shop-2000.webp`, the second `seconds-2000.webp`, the third `till-2000.webp`. The short text under the title is the post's
**Excerpt**. The second article is "What the app does in the first few seconds after you post", handle
`first-few-seconds-after-you-post`, tag `Getting seen`, dated 26 December 2026, body in
`store/article-first-few-seconds-after-you-post.html`. The third is "Why a hundred thousand views can make no money", handle
`hundred-thousand-views-no-money`, tag `Getting paid`, dated 26 December 2026 (later in the day than the second), body in
`store/article-hundred-thousand-views-no-money.html`. The "Loading…" cards are blocks: theme editor, Articles page, Articles list.

## 9. Publish the theme
**Online Store → Themes → Publish**. Safe while the store still has its password.

## 10. Payments, tax and checkout
- **Settings → Payments**: turn on Shopify Payments.
- **Settings → Taxes and duties**: set this up the same way you do on Whop.
- **Settings → Checkout**: no shipping needed for digital products.

## 11. Cookies, analytics and the Meta Pixel
The Shopify theme does not load Google Analytics or the Meta Pixel itself (the website does).
On Shopify:
- **Settings → Customer privacy → Cookie banner**: turn it on for the UK. The footer's "Cookies"
  link opens its preferences.
- Install **Google & YouTube** (for GA4 `G-18K8CPN87X`) and **Facebook & Instagram** (for the
  Pixel `999061072661691`). These report real purchases, which Whop could not.

## 12. Email signups
Every sign-up form in the store saves to Shopify, not Mailchimp. People appear under **Customers** as
email subscribers, tagged `Free database`, or `Waiting list` plus `Waiting for <name>` when they pressed
Get notified. Shopify only tags a person the first time they sign up. Someone already on the list who
presses Get notified stays subscribed but gets no new tag, so when a database comes out, email all
subscribers, not only that tag. Emails go out from the **Messaging** app. Shopify only accepts sign-ups made on the store
itself, so metaneoacademy.com keeps using Mailchimp until the domain moves. Then export the Mailchimp
list and import it under **Customers → Import**.

Shopify runs a spam check (hCaptcha) on every sign-up. It takes about five seconds, and it sometimes goes
quiet and sends nothing. The button says "Sending…", the check is asked again after 9 seconds, and after 18
seconds the visitor gets the PDF anyway, with a box on the download page to save their email. The check can
be turned off under **Online Store → Preferences**, but then bots can fill the list with fake addresses.

## 13. Redirects
**Content → Menus → View URL redirects → Import** → `store/redirects.csv`. Old links such as
`/book.html` and `/ebooks.html` then land on the new pages, which keeps Google rankings.
After step 3, also add redirects to the file links Shopify shows you in Content → Files:
`/attention-to-income-2027.pdf` and the old `/social-media-monetisation-2026.pdf` both go to the 2027 PDF,
and `/3-gap-diagnostic.pdf` goes to its own file.

## 14. Test, then launch
1. Place a test order for one guide and for the Series. Check the download links arrive.
2. **Settings → Domains → Connect existing domain**: metaneoacademy.com, set as primary.
   GitHub Pages stops serving the site once the domain points at Shopify.
3. **Online Store → Preferences**: remove the password.
4. Submit `metaneoacademy.com/sitemap.xml` in Google Search Console.
