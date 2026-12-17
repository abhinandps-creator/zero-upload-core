# ZeroUpload

Browser-based file converters and calculators deployed as Cloudflare Workers Static Assets.

## What is included

- Existing dedicated tool pages plus Developer Toolkit and Calculator Toolkit landing pages with route-specific titles, canonical URLs, descriptions, instructions and FAQs.
- Image conversion: WEBP to PNG/JPG, HEIC to JPG, PNG to JPG/WEBP/ICO and JPG to PNG/WEBP.
- Image compression targeting 50 KB and 100 KB, with achieved size reported, and passport photo resizing presets.
- Unit converters: cm/inches, kg/lbs, square feet/land cents and square metres/square feet.
- Data utilities: JSON to CSV and CSV to JSON.
- Time utilities: IST to Eastern Time and Unix timestamp conversion.
- Text utilities: URL component encoding/decoding and UTF-8 Base64 encoding/decoding.
- Developer Toolkit: JSON formatting, Base64 and URL encoding, JWT payload decoding (without signature verification), UUID generation, Web Crypto SHA hashing, secure random password generation, regex testing, HEX/RGB/HSL conversion, HTML entities, timestamps, slug generation, text diff, CSV-to-JSON and Lorem Ipsum.
- Calculator Toolkit: percentage, discount, GST, EMI, simple/compound interest, age, date difference, BMI, CAGR, profit margin and tip splitting.
- Installable PWA foundation with a small offline app shell and local service-worker cache.
- Responsive tool directory with client-side search, 404 page, About, How it Works, Contact, Privacy and Terms pages.
- XML sitemap, robots.txt, llms.txt and SoftwareApplication structured data.

## Browser-only processing and privacy

All file conversion, calculations and text/data processing run in the visitor's browser. ZeroUpload has no file-processing API, account system, database or application server, and does not send user files or tool inputs to a processing service. Normal website delivery still requires static hosting and transfers the page, scripts and configuration to the visitor; after caching, supported tools can work offline. A first-time visit cannot have literally zero hosting or network delivery. The HEIC tool relies on native browser decoding; if the browser cannot decode HEIC/HEIF, it reports the limitation instead of uploading the file or fetching a third-party decoder. Keep the privacy page accurate if analytics, advertising or any other third-party script is added.

Some operations have limitations: JPG cannot retain transparency; canvas compression can miss a target size; passport resizing does not validate official photo criteria; browser support varies; CSV/JSON conversions expect tabular records. Keep source files and review outputs before important use.

## Deploy to Cloudflare without GitHub secrets

Production deployment is handled by **Cloudflare Workers Builds**, which connects Cloudflare directly to this GitHub repository. GitHub Actions does not need a Cloudflare API token or account ID secret.

The GitHub Actions workflow at `.github/workflows/deploy.yml` only validates JavaScript syntax, routes and SEO assets. It does not publish the site.

### One-time Cloudflare setup

1. Sign in to the Cloudflare dashboard and open **Workers & Pages**.
2. Select the existing Worker named **zeroupload**. This matches the existing public Worker address `zeroupload.helloabhinandpsblog.workers.dev` and the `name = "zeroupload"` value in `wrangler.toml`.
3. Open **Settings → Builds → Connect** and authorize the Cloudflare GitHub integration if prompted.
4. Select the repository **abhinandps-creator/zero-upload-core** and production branch **main**.
5. Set the root directory to the repository root. Leave the build command empty because this is a static site with no compile step. Set the deploy command to `npx wrangler deploy` (or keep Cloudflare's default).
6. Save the settings. Pushes to `main` will then trigger Cloudflare Builds and publish the Worker. Check the build status in **Workers & Pages → zeroupload → Builds**.

No Cloudflare credentials need to be pasted into GitHub Actions secrets. Cloudflare manages the deployment connection on its side and can generate the build API token automatically. The first connection/authorization and build settings must still be completed in the Cloudflare dashboard.

### Connect zeroupload.online

The custom domain and DNS remain managed in Cloudflare:

1. Confirm that `zeroupload.online` is attached to the same Cloudflare account and its DNS is active.
2. In **Workers & Pages → zeroupload → Settings → Domains & Routes**, confirm that `zeroupload.online` is attached as a custom domain. Add `www.zeroupload.online` only if you want it served too.
3. Add a redirect rule from `www` to the canonical apex domain (or choose the opposite direction and update every canonical/sitemap URL consistently).
4. Confirm TLS is active, then test the home page, one converter, the sitemap and the privacy/contact pages over HTTPS.

The GitHub repository alone cannot connect a Cloudflare account, authorize GitHub access, or change DNS/custom-domain settings. Do not mark the domain live until Cloudflare reports a successful production deployment and the live checks succeed.

## AdSense and search launch checklist

The code includes useful content pages, navigation, contact details, privacy and terms pages, crawlable URLs, structured data, robots and a sitemap. That does **not** guarantee AdSense approval, indexing, rankings, traffic or a specific daily visitor count.

Before applying:
- Deploy the finished site on the real domain and test it on mobile and desktop.
- Improve tool pages with original demonstrations, examples, screenshots or genuinely useful guidance; do not mass-publish thin doorway pages.
- Review privacy and cookie disclosures against the real Cloudflare, analytics, consent and ad configuration.
- Add the AdSense site code only when Google provides it; add the real publisher ID to `ads.txt` when prompted. Do not publish a placeholder publisher ID.
- Apply for AdSense and wait for Google's site review. Ads cannot show until the site is approved.
- Verify the domain in Search Console and submit `https://zeroupload.online/sitemap.xml`.
- Validate canonical URLs, page speed, structured data, mobile layout, internal links, 404 behavior and crawl access.

Search engines and AI answer systems decide crawling, citation and rankings independently. There is no reliable method to guarantee first place or millions of daily visitors.

## Local preview

Serve the repository root with any static web server. For example:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`. Opening index.html directly as a file may block the fetch of `tools.json`, so use a local server.

## Ownership and support

Contact: helloabhinandpsblog@gmail.com

## SEO, GEO and category directory

The public crawler files `robots.txt`, `llms.txt` and `llms-full.txt` document the current catalog and its browser-processing/privacy caveats. The eight additional category hubs link the real tool records in `tools.json`. The developer and calculator collections continue to use their existing interactive toolkit routes.

The reusable generators are:
- `scripts/seo-generator.mjs`: applies validated metadata, SoftwareApplication/WebApplication, FAQPage, HowTo and BreadcrumbList JSON-LD, direct answers, visible FAQs, comparison tables, reserved ad-space geometry and same-category related links to existing dedicated tool routes.
- `scripts/generate-sitemap.mjs`: rebuilds the sitemap from actual static `index.html` routes, including lastmod and priority.

Run `node scripts/seo-generator.mjs --check` to inspect planned page updates or `node scripts/seo-generator.mjs --write` to apply them. Run `node scripts/generate-sitemap.mjs` to regenerate the sitemap.

The ad containers are layout reservations only: they do not create AdSense ad units, guarantee revenue or provide legal consent. Configure a Google-certified CMP in the AdSense account for locations where Google's consent requirements apply. No code or content change can guarantee AdSense approval, search rankings, AI citations or a particular traffic volume.

## IndexNow submission after deployment

The repository includes a public IndexNow verification file at `/6c2f9a7e4d1b8f3a5c0e7d9b2a6f1c84.txt` and a manual sitemap submission script. After Cloudflare Workers Builds reports that the production deployment has completed, run:

```bash
node scripts/ping-indexnow.mjs
```

The script reads the live canonical sitemap and submits its URLs to IndexNow. It does not deploy the site and should not be run as a substitute for confirming that the production build is live. Google Search Console sitemap submission remains a separate step.
