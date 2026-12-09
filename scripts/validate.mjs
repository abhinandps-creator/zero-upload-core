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

if (fail.length) {
  console.error("ZeroUpload validation failed:");
  fail.forEach(x => console.error(" - " + x));
  process.exit(1);
}
console.log("ZeroUpload validation passed: " + tools.length + " tool pages and required SEO/legal assets found.");
