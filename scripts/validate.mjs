import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fail = [];
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const tools = JSON.parse(read("tools.json"));
const supported = new Set(["image","heic","ico","compress","passport","unit","jsoncsv","timezone","text","timestamp","hub","imageedit","imagebase64","textutil","mathutil"]);
if (!Array.isArray(tools) || tools.length < 20) fail.push("tools.json must contain at least 20 tool definitions");
const slugs = new Set();
for (const tool of tools) {
  if (!tool.slug || slugs.has(tool.slug)) fail.push("Missing or duplicate slug: " + tool.slug);
  slugs.add(tool.slug);
  if (tool.kind !== tool.type || !supported.has(tool.kind)) fail.push("Missing/unsupported engine kind for " + tool.slug);
  if (!tool.title || !tool.description || !tool.intro) fail.push("Missing copy for " + tool.slug);
  const pagePath = path.join(root, tool.slug, "index.html");
  if (!fs.existsSync(pagePath)) fail.push("Missing static page: " + tool.slug + "/index.html");
  else {
    const html = fs.readFileSync(pagePath, "utf8");
    if (!html.includes('data-slug="' + tool.slug + '"')) fail.push("Page slug mismatch: " + tool.slug);
    if (!html.includes('rel="canonical"')) fail.push("Missing canonical URL: " + tool.slug);
    if (!html.includes("<h1>")) fail.push("Missing H1: " + tool.slug);
    if (!html.includes("Frequently asked questions")) fail.push("Missing FAQ section: " + tool.slug);
  }
}
for (const file of ["index.html","home.js","app.js","developer-tools.js","calculators.js","sw.js","manifest.webmanifest","style.css","home.css","favicon.svg","robots.txt","sitemap.xml","llms.txt","wrangler.toml","_headers","about/index.html","how-it-works/index.html","contact/index.html","privacy/index.html","terms/index.html","404.html"]) {
  if (!fs.existsSync(path.join(root,file))) fail.push("Missing required file: " + file);
}
const home = read("index.html");
for (const slug of slugs) if (!home.includes('href="/' + slug + '/"') && !["json-validator","url-encoder-decoder","unix-timestamp-converter"].includes(slug)) fail.push("Homepage missing crawlable link for " + slug);
for (const slug of ["developer-tools","calculators"]) if (!slugs.has(slug)) fail.push("Toolkit missing from tools.json: " + slug);
const homepage = read("index.html");
for (const action of ["json","base64","url","jwt","uuid","hash","password","regex","color","html","timestamp","lorem","slug","diff","csv"]) {
  const present = homepage.includes("/developer-tools/?tool=" + action) || (action === "url" && homepage.includes('href="/url-encoder-decoder/"')) || (action === "timestamp" && homepage.includes('href="/unix-timestamp-converter/"'));
  if (!present) fail.push("Homepage missing developer tool deep link: " + action);
}
for (const action of ["percent","discount","gst","emi","simple","compound","age","date","bmi","cagr","margin","tip"]) if (!homepage.includes("/calculators/?calculator=" + action)) fail.push("Homepage missing calculator deep link: " + action);
const sitemap = read("sitemap.xml");
for (const slug of slugs) if (!sitemap.includes("https://zeroupload.online/" + slug + "/")) fail.push("Sitemap missing " + slug);
if (!sitemap.includes("https://zeroupload.online/")) fail.push("Sitemap missing homepage");
if (!read("robots.txt").includes("https://zeroupload.online/sitemap.xml")) fail.push("robots.txt missing sitemap URL");
if (!read("index.html").includes("/home.js")) fail.push("Homepage missing home.js");
if (!/tool\.kind\s*===?\s*["']unit["']/.test(read("app.js"))) fail.push("Unit converter dispatcher missing");
const appSource = read("app.js");
for (const kind of ["imageedit","imagebase64","textutil","mathutil"]) {
  if (!appSource.includes('tool.kind === "' + kind + '"')) fail.push("Missing app engine dispatcher for " + kind);
}

for (const route of ["image-converters","image-compression","image-resizing","image-editing","unit-converters","data-converters","text-utilities","time-converters"]) {
  if (!fs.existsSync(path.join(root, route, "index.html"))) fail.push("Missing category hub: " + route);
  if (!home.includes('href="/' + route + '/"')) fail.push("Homepage missing category hub link: " + route);
}
for (const bot of ["Googlebot","Bingbot","OAI-SearchBot","ChatGPT-User","PerplexityBot","ClaudeBot","Applebot-Extended","Bytespider"]) {
  if (!read("robots.txt").includes("User-agent: " + bot)) fail.push("robots.txt missing crawler: " + bot);
}
for (const file of ["llms.txt","llms-full.txt","scripts/seo-generator.mjs","scripts/generate-sitemap.mjs"]) {
  if (!fs.existsSync(path.join(root,file))) fail.push("Missing SEO/GEO generator asset: " + file);
}


const canonicalTag = (html) => {
  const tags = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi) || [];
  return tags.map(tag => tag.match(/\bhref=["']([^"']+)["']/i)?.[1]).filter(Boolean);
};
for (const tool of tools) {
  const html = read(path.join(tool.slug, "index.html"));
  const canonicals = canonicalTag(html);
  const expected = "https://zeroupload.online/" + tool.slug + "/";
  if (canonicals.length !== 1 || canonicals[0] !== expected) {
    fail.push("Canonical must be unique and self-referencing: " + tool.slug);
  }
}
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].trim());
if (new Set(sitemapLocs).size !== sitemapLocs.length) fail.push("Sitemap contains duplicate URLs");
for (const loc of sitemapLocs) {
  try {
    const url = new URL(loc);
    if (url.origin !== "https://zeroupload.online" || url.search || url.hash || !url.pathname.endsWith("/")) {
      fail.push("Sitemap URL is not a clean canonical URL: " + loc);
      continue;
    }
    const routeFile = url.pathname === "/" ? "index.html" : url.pathname.slice(1) + "index.html";
    if (!fs.existsSync(path.join(root, routeFile))) fail.push("Sitemap points to a missing route: " + loc);
  } catch {
    fail.push("Sitemap contains an invalid URL: " + loc);
  }
}
if (!/noindex[, ]+follow/i.test(read("404.html"))) fail.push("404 page must remain noindex");
if (/^\s*X-Robots-Tag:\s*index/i.test(read("_headers"))) {
  fail.push("Do not apply an indexable robots header globally; it can affect 404 responses");
}
if (!read("sw.js").match(/zeroupload-shell-v\d+/)) fail.push("Service worker cache version is missing");
if (read("index.html").includes(">undefined</svg>")) fail.push("Homepage contains an undefined SVG icon");


const allHtmlRoutes = [];
function walkHtml(dir, prefix = "") {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if ([".git", ".github", "node_modules", "scripts"].includes(entry.name)) continue;
    const rel = prefix ? prefix + "/" + entry.name : entry.name;
    const abs = path.join(root, dir, entry.name);
    if (entry.isDirectory()) walkHtml(rel);
    else if (entry.isFile() && entry.name === "index.html") {
      allHtmlRoutes.push(rel === "index.html" ? "https://zeroupload.online/" : "https://zeroupload.online/" + rel.replace(/\/index\.html$/, "") + "/");
    }
  }
}
walkHtml("");
const sitemapSet = new Set(sitemapLocs);
for (const route of allHtmlRoutes) {
  if (!sitemapSet.has(route)) fail.push("Published HTML route missing from sitemap: " + route);
}
for (const loc of sitemapLocs) {
  const pathname = new URL(loc).pathname;
  const file = pathname === "/" ? "index.html" : pathname.slice(1) + "index.html";
  const html = read(file);
  const canonicals = canonicalTag(html);
  if (canonicals.length !== 1 || canonicals[0] !== loc) {
    fail.push("Sitemap page must have exactly one self-referencing canonical: " + loc);
  }
  if (/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*\bcontent=["'][^"']*noindex/i.test(html)) {
    fail.push("Noindex page must not be included in sitemap: " + loc);
  }
}
if (!/^<\?xml version=["']1\.0["'] encoding=["']UTF-8["']\?>/i.test(sitemap.trim())) {
  fail.push("Sitemap must begin with a UTF-8 XML declaration");
}
if (!sitemap.includes("<urlset") || !sitemap.includes("</urlset>")) {
  fail.push("Sitemap must contain a complete urlset document");
}


const requiredInfoRoutes = ["about", "contact", "privacy", "terms"];
for (const slug of requiredInfoRoutes) {
  const file = slug + "/index.html";
  if (!fs.existsSync(path.join(root, file))) fail.push("Missing required information page: " + file);
  else {
    const html = read(file);
    if (!html.includes("<h1>")) fail.push("Missing H1 on information page: " + slug);
    if (!html.includes('rel="canonical"')) fail.push("Missing canonical on information page: " + slug);
  }
}
const editorialRoutes = tools.filter(tool => tool.type !== "hub");
for (const tool of editorialRoutes) {
  const html = read(tool.slug + "/index.html");
  if (!html.includes('id="tool-guide-heading"')) fail.push("Missing unique educational guide: " + tool.slug);
  if (!html.includes('"@type":"FAQPage"') && !html.includes('"@type": "FAQPage"')) fail.push("Missing FAQPage JSON-LD: " + tool.slug);
  const guideStart = html.indexOf('<section class="tool-guide"');
  const guideEnd = html.indexOf("</section>", guideStart);
  const guide = guideStart >= 0 && guideEnd >= 0 ? html.slice(guideStart, guideEnd) : "";
  const words = guide.replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/gi, " ").split(/\\s+/).filter(Boolean).length;
  if (words < 250) fail.push("Educational section is too short: " + tool.slug + " (" + words + " words)");
}
const homepageSeo = read("index.html");
for (const marker of ['id="why-zero-upload"', 'id="home-faq-title"', '"@type":"FAQPage"']) {
  if (!homepageSeo.includes(marker)) fail.push("Homepage is missing trust/FAQ section marker: " + marker);
}
\nif (fail.length) {
  console.error("ZeroUpload validation failed:");
  fail.forEach(x => console.error(" - " + x));
  process.exit(1);
}
console.log("ZeroUpload validation passed: " + tools.length + " tool pages and required SEO/legal assets found.");
