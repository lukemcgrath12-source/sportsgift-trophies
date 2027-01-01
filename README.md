# SportsGift Trophies website

Static HTML site deployed on Vercel from the `main` branch. No framework and no build step on Vercel.

Pages are served without `.html` (`cleanUrls` in `vercel.json`): `medals.html` is `/medals`, and the old `.html` addresses redirect. Link to pages without the extension (`href="medals"`, home is `/`).

## Structure

- `*.html` – one file per page. Page content sits inside `<main id="main">`.
- `assets/css/sg.css` – all site styles, one file. Fonts are Oswald (headings, buttons) and Source Sans 3 (body), self-hosted in `assets/fonts/`.
- `assets/js/site.js` – all site behaviour: menu, quote modal, FAQ, quote forms, catalogue filter, gallery lightbox, tracking.
- `assets/js/sg-chat.js` – the chat assistant (same build as the LPS one). Collects quote details and emails them through Web3Forms. Only sportsgift.com.au sends; previews show the card but send nothing. On phones it adds a Chat button to the bottom bar instead of a floating button. It reads the page's sport, shows products from `assets/js/products.json`, and sends the visitor's quote list with the chat.
- `assets/js/sg-engrave.js` – the engraving preview on `engraving.html` (`#preview`): pick one of four real trophies from the range, lettering and three lines of wording, drawn onto the plate of the product photo. Its button adds the trophy to the quote list and carries the wording into the quote form.
- `assets/video/` – the workshop video on the About page (1080 x 1920, 15 seconds). Loads only when played.
- `assets/js/sg-ads.js` – Meta pixel and Google Ads. Off until the IDs at the top of the file are filled in.
- `_partials/reviews.html` – the Google reviews block on the home, sport and product pages. Update the rating here.
- `api/chat.js` – AI replies for the assistant, through Vercel AI Gateway (no key needed). If it fails the assistant uses its scripted questions.
- `_partials/` – shared markup that appears on every page: `head`, `header`, `footer`, `mbar` (phone action bar) and `quote-form`.
- `tools/build.mjs` – copies the partials into every page.
- `catalogues/` – supplier PDF catalogues. `assets/images/catalogues/` holds their cover images.

## Changing the header, footer, phone bar or quote form

1. Edit the file in `_partials/`.
2. Run `node tools/build.mjs`. It updates every page between the `<!-- @include ... -->` and `<!-- @end ... -->` markers.
3. Run `node tools/build.mjs --check` before committing. It fails if any page is out of date.

Never edit the markup between include markers directly in a page; the next build overwrites it.

Include options:

- `<!-- @include header active="about.html" -->` highlights the current menu item.
- `<!-- @include quote-form subject="Netball page" sport="Netball" -->` sets the enquiry email subject and preselects the sport.

## Quote forms

Every quote form has `data-quote-form` and posts to Web3Forms. On success the visitor goes to `/thank-you`, which is how enquiries are counted in Vercel Analytics. On failure the form shows an error with the phone number.

## Adding a page

Copy an existing page with the same layout, change the title, description, canonical URL and content inside `<main>`, run the build, then add the page to `sitemap.xml`.
