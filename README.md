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
- Cloudflare deployment workflow under `.github/workflows/deploy-zeroupload.yml`.

## Browser-only processing and privacy

The conversion engine runs in the visitor's browser. ZeroUpload has no file-processing API, account system, database or application server. Normal website delivery requests still reach Cloudflare. The HEIC tool currently relies on native browser decoding. If the browser cannot decode a HEIC/HEIF file, the tool explains the limitation rather than fetching a third-party CDN library. Keep the privacy page accurate if analytics, advertising or any other third-party script is added.

Some operations have limitations: JPG cannot retain transparency; canvas compression can miss a target size; passport resizing does not validate official photo criteria; browser support varies; CSV/JSON conversions expect tabular records. Keep source files and review outputs before important use.

## Deploy to Cloudflare

This is a standalone repository for ZeroUpload. All site files live at the repository root; it contains no DocuWorko project files.

The GitHub Actions workflow at `.github/workflows/deploy.yml` validates the site on pushes to `main` and can deploy it to Cloudflare when the required repository secrets are configured. In GitHub repository settings, add these Actions secrets:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with permission to deploy Workers.
- `CLOUDFLARE_ACCOUNT_ID`: the target Cloudflare account ID.

Then open **Actions → Validate and deploy ZeroUpload → Run workflow**. The same workflow runs automatically after changes to the ZeroUpload folder. The first deployment publishes the Worker to its `workers.dev` address.

### Connect zeroupload.online

1. Add `zeroupload.online` to the same Cloudflare account and complete its nameserver/DNS setup with your registrar.
2. In Cloudflare, open **Workers & Pages → zeroupload-online → Settings → Domains & Routes** and add `zeroupload.online` as a custom domain. Add `www.zeroupload.online` only if you want it served too.
3. Add a redirect rule from `www` to the canonical apex domain (or choose the opposite direction and update every canonical/sitemap URL consistently).
4. Wait for Cloudflare to provision TLS, then test the home page, one converter, the sitemap and the privacy/contact pages over HTTPS.

The connected Cloudflare account and DNS zone are not configured by the GitHub repository itself. The site is not live until deployment and domain setup are completed. Do not mark the domain live until these steps and the live checks succeed.

## AdSense and search launch checklist

The code includes useful content pages, navigation, contact details, privacy and terms pages, crawlable URLs, structured data, robots.txt and a sitemap. That does **not** guarantee AdSense approval, indexing, rankings, traffic or a specific daily visitor count.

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
