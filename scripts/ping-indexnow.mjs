// Submit the deployed canonical sitemap to IndexNow.
// Run after Cloudflare Workers Builds has published the latest commit:
//   node scripts/ping-indexnow.mjs
// Optional environment variables: SITE_ORIGIN, INDEXNOW_KEY, INDEXNOW_KEY_LOCATION.
const SITE_ORIGIN = (process.env.SITE_ORIGIN || "https://zeroupload.online").replace(/\/$/, "");
const KEY = process.env.INDEXNOW_KEY || "6c2f9a7e4d1b8f3a5c0e7d9b2a6f1c84";
const KEY_LOCATION = process.env.INDEXNOW_KEY_LOCATION || `${SITE_ORIGIN}/${KEY}.txt`;

async function main() {
  const sitemapResponse = await fetch(`${SITE_ORIGIN}/sitemap.xml`);
  if (!sitemapResponse.ok) throw new Error(`Sitemap request failed: HTTP ${sitemapResponse.status}`);
  const xml = await sitemapResponse.text();
  const urlList = [...xml.matchAll(/<loc>\s*(https?:\/\/[^<]+)\s*<\/loc>/gi)]
    .map(match => match[1].trim())
    .filter(url => new URL(url).origin === new URL(SITE_ORIGIN).origin);
  if (!urlList.length) throw new Error("No canonical URLs found in sitemap.");

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_ORIGIN).host,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList
    })
  });
  if (![200, 202].includes(response.status)) {
    throw new Error(`IndexNow rejected the request: HTTP ${response.status} ${await response.text()}`);
  }
  console.log(`IndexNow accepted ${urlList.length} sitemap URLs (HTTP ${response.status}).`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
