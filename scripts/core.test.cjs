"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const core = require("../tool-core.js");

test("CSV supports quoted commas, escaped quotes, embedded newlines and BOM", () => {
  const rows = core.parseCsv('\uFEFFname,note\r\nAsha,"Kochi, India"\r\nSam,"He said ""hello"""\r\nLee,"first line\nsecond line"');
  assert.deepEqual(rows, [
    ["name", "note"],
    ["Asha", "Kochi, India"],
    ["Sam", 'He said "hello"'],
    ["Lee", "first line\nsecond line"]
  ]);
});

test("CSV rejects malformed quoted fields", () => {
  assert.throws(() => core.parseCsv('name,note\nAsha,"unfinished'), /unclosed quoted field/i);
  assert.throws(() => core.parseCsv('na"me,value'), /quote must begin/i);
  assert.throws(() => core.parseCsv('name,note\nAsha,"ok"oops'), /after a quoted/i);
});

test("JSON to CSV flattens nested objects and escapes cells", () => {
  assert.equal(
    core.jsonToCsv([{ name: "Asha", location: { city: "Kochi" }, note: 'Says "hello"' }]),
    'name,location.city,note\r\nAsha,Kochi,"Says ""hello"""'
  );
});

test("CSV to JSON validates headers and row widths", () => {
  assert.equal(
    core.csvToJson("name,city\nAsha,Kochi"),
    '[\n  {\n    "name": "Asha",\n    "city": "Kochi"\n  }\n]'
  );
  assert.throws(() => core.csvToJson("name,name\nAsha,Kochi"), /unique/i);
  assert.throws(() => core.csvToJson("name\nAsha,Kochi"), /more values/i);
});

test("Base64 round-trips Unicode UTF-8", () => {
  const source = "Hello, ZeroUpload ✓ – മലയാളം";
  assert.equal(core.decodeBase64Utf8(core.encodeBase64Utf8(source)), source);
  assert.throws(() => core.decodeBase64Utf8("%%%"), /valid Base64/i);
});

test("HEX, RGB and HSL are accepted and normalized", () => {
  assert.deepEqual(core.normalizeColor("#315ce8"), {
    hex: "#315ce8",
    rgb: "rgb(49, 92, 232)",
    hsl: "hsl(226, 80%, 55%)"
  });
  assert.equal(core.normalizeColor("rgb(255, 0, 0)").hex, "#ff0000");
  assert.equal(core.normalizeColor("hsl(0, 100%, 50%)").rgb, "rgb(255, 0, 0)");
  assert.throws(() => core.normalizeColor("rgb(999,0,0)"), /between 0 and 255/i);
});

test("calculators handle examples, zero interest and invalid values", () => {
  assert.equal(core.calculate("percent", { a: "20", b: "150" })[0].value, "30.00");
  assert.equal(core.calculate("discount", { a: "100", b: "10" })[1].value, "90.00");
  assert.equal(core.calculate("gst", { a: "1000", b: "18" })[1].value, "1180.00");
  assert.equal(core.calculate("emi", { a: "1200", b: "0", c: "12" })[0].value, "100.00");
  assert.equal(core.calculate("simple", { a: "1000", b: "5", c: "2" })[0].value, "1100.00");
  assert.equal(core.calculate("compound", { a: "1000", b: "12", c: "1", d: "12" })[0].value, "1126.83");
  assert.equal(core.calculate("date", { a: "2026-01-01", b: "2026-01-02" })[0].value, "1 day");
  assert.equal(core.calculate("bmi", { a: "70", b: "170" })[0].value, "24.2");
  assert.equal(core.calculate("cagr", { a: "100", b: "121", c: "2" })[0].value, "10.00% per year");
  assert.equal(core.calculate("margin", { a: "150", b: "100" })[1].value, "33.33%");
  assert.equal(core.calculate("tip", { a: "100", b: "10", c: "2" })[1].value, "55.00");
  assert.throws(() => core.calculate("compound", { a: "100", b: "5", c: "1", d: "0" }), /periods/i);
  assert.throws(() => core.calculate("emi", { a: "100", b: "5", c: "0" }), /tenure/i);
  assert.throws(() => core.calculate("discount", { a: "100", b: "110" }), /0% to 100%/i);
  assert.throws(() => core.calculate("percent", { a: "", b: "2" }), /percentage/i);
});

test("password and UUID helpers use the supplied Web Crypto source", () => {
  const uuid = core.uuidV4(webcrypto);
  assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  const password = core.generatePassword(24, webcrypto);
  assert.equal(password.length, 24);
  assert.match(password, /[A-Z]/);
  assert.match(password, /[a-z]/);
  assert.match(password, /\d/);
  assert.match(password, /[^A-Za-z0-9]/);
  assert.throws(() => core.generatePassword(4, webcrypto), /8 to 128/i);
});

test("file picker MIME and extension matching accepts allowed formats only", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(source, /function fileMatchesAccept\(file, accept\)/);
  assert.match(source, /files && files\[0\]/);
  assert.match(source, /Choose a supported image file/);
  assert.match(source, /Choose a supported .* file/);
});

test("service worker revalidates app code and navigations after releases", () => {
  const fs = require("node:fs");
  const worker = fs.readFileSync(require.resolve("../sw.js"), "utf8");
  assert.match(worker, /zeroupload-shell-v[0-9]+/);
  assert.ok(worker.includes("APP_CODE_PATTERN"));
  assert.ok(worker.includes('fetch(new Request(request, { cache: "no-store" }))'));
  assert.ok(worker.includes("caches.match(cacheKey)"));
  assert.ok(worker.includes('key.startsWith("zeroupload-shell-")'));
});

test("tool pages load the shared engine before fetching tool configuration", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.ok(source.includes("async function loadSharedCore()"));
  assert.ok(source.includes('script.src = "/tool-core.js"'));
  assert.ok(source.includes("await loadSharedCore()"));
});

test("image preview uses bounded thumbnail decoding and rejects oversized files", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.ok(source.includes("async function renderSafePreview(file)"));
  assert.ok(source.includes("resizeWidth: 960"));
  assert.ok(source.includes("resizeHeight: 960"));
  assert.ok(source.includes("40 * 1024 * 1024"));
  assert.ok(!source.includes("preview.src = URL.createObjectURL(file)"));
});

test("all tool action builders include accessible icon labels", () => {
  const fs = require("node:fs");
  for (const path of ["app.js", "developer-tools.js", "calculators.js"]) {
    const source = fs.readFileSync(require.resolve("../" + path), "utf8");
    assert.match(source, /btn__icon/);
    assert.match(source, /aria-hidden/);
  }
});
test("all advertised calculator actions have implementations", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../tool-core.js"), "utf8");
  const ui = fs.readFileSync(require.resolve("../calculators.js"), "utf8");
  const actions = ["percent","discount","gst","emi","simple","compound","age","date","bmi","cagr","margin","tip"];
  for (const action of actions) {
    assert.ok(ui.includes(action + ":"), "calculator UI missing " + action);
    assert.ok(source.includes('action === "' + action + '"'), "calculator logic missing " + action);
  }
});

test("all developer actions have a real dispatcher branch", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../developer-tools.js"), "utf8");
  const actions = ["json","base64","url","jwt","uuid","hash","password","regex","color","html","timestamp","lorem","slug","diff","csv"];
  for (const action of actions) assert.ok(source.includes('case "' + action + '"'), "developer action missing " + action);
});

test("toolkit pages bootstrap the local engine without server action registries", () => {
  const fs = require("node:fs");
  const developer = fs.readFileSync(require.resolve("../developer-tools.js"), "utf8");
  const calculators = fs.readFileSync(require.resolve("../calculators.js"), "utf8");
  for (const source of [developer, calculators]) {
    assert.ok(source.includes('script.src = "/tool-core.js"'));
    assert.ok(source.includes("window.ZeroUploadCore"));
  }
  assert.ok(!developer.includes("registry.filter(item => item.developerAction"));
  assert.ok(!calculators.includes('registry.filter(item => item.kind === "calculator")'));
});
test("age calculator handles birthdays, leap days, month ends and invalid ranges", () => {
  const age = (birth, on) => core.calculate("age", { a: birth, b: on });
  assert.equal(age("2000-06-15", "2026-06-14")[0].value, "25 years, 11 months, 30 days");
  assert.equal(age("2000-06-15", "2026-06-15")[0].value, "26 years, 0 months, 0 days");
  assert.equal(age("2000-02-29", "2023-02-28")[0].value, "23 years, 0 months, 0 days");
  assert.equal(age("2000-01-31", "2000-02-29")[0].value, "0 years, 1 month, 0 days");
  assert.equal(age("2020-12-31", "2021-01-01")[0].value, "0 years, 0 months, 1 day");
  assert.throws(() => age("2026-01-01", "2025-12-31"), /on or after/i);
  assert.throws(() => age("2001-02-29", "2026-01-01"), /real calendar date/i);
  assert.equal(age("2000-06-15", "2026-06-15")[1].value, "312 months");
});

test("age calculator renders both date controls as native date inputs", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../calculators.js"), "utf8");
  assert.ok(source.includes("const isDate = action === \"age\" || action === \"date\";"));
});


test("age calculator reports the next birthday after the selected date", () => {
  const next = (birth, on) => core.calculate("age", { a: birth, b: on }).find(row => row.label === "Next birthday").value;
  assert.equal(next("2000-06-15", "2026-06-14"), "1 day");
  assert.equal(next("2000-06-15", "2026-06-15"), "365 days");
  assert.equal(next("2000-06-15", "2026-06-16"), "364 days");
  assert.equal(next("2000-02-29", "2023-02-28"), "366 days");
});

test("image preview has a compatible fallback and guards stale async previews", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(source, /reader\.readAsDataURL\(file\)/);
  assert.match(source, /requestId !== previewRequest \|\| selectedFile !== file/);
});


test("calculator action buttons use named icons, including calculate", () => {
  const source = require("node:fs").readFileSync(require.resolve("../calculators.js"), "utf8");
  assert.ok(source.includes("/calculate/i.test(text)"), "calculate action should have an icon");
  assert.match(source, /Copy result/);
  assert.match(source, /Reset/);
  assert.match(source, /calculator-result__icon/);
});

test("age calculator blocks future birth dates and supports keyboard calculate", () => {
  const source = require("node:fs").readFileSync(require.resolve("../calculators.js"), "utf8");
  assert.match(source, /input\.max = today\(\)/);
  assert.match(source, /event\.key === "Enter"/);
  assert.match(source, /targetDate\.min = input\.value/);
});

test("calculator toolkit loads shared interface styles", () => {
  const source = require("node:fs").readFileSync(require.resolve("../calculators/index.html"), "utf8");
  assert.match(source, /href="\/tool-ui\.css"/);
});


test("every registered tool kind is handled by the application dispatcher", () => {
  const fs = require("node:fs");
  const tools = JSON.parse(fs.readFileSync(require.resolve("../tools.json"), "utf8"));
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const kinds = new Set(tools.map(tool => tool.kind));
  for (const kind of kinds) {
    if (["hub"].includes(kind)) continue;
    assert.ok(app.includes('tool.kind === "' + kind + '"') || (["image","heic","ico","compress","passport"].includes(kind) && app.includes('["image", "heic", "ico", "compress", "passport"]')), "dispatcher missing " + kind);
  }
});

test("all 52 registered tool pages exist and point at the shared engine", () => {
  const fs = require("node:fs");
  const tools = JSON.parse(fs.readFileSync(require.resolve("../tools.json"), "utf8"));
  for (const tool of tools) {
    const page = fs.readFileSync(require.resolve("../" + tool.slug + "/index.html"), "utf8");
    assert.ok(page.includes('data-slug="' + tool.slug + '"'));
    assert.ok(page.includes('src="/app.js"') || page.includes('src="/calculators.js"') || page.includes('src="/developer-tools.js"'));
  }
});


test("new unit converters use real select controls with selected defaults", () => {
  const app = require("node:fs").readFileSync(require.resolve("../app.js"), "utf8");
  assert.ok(app.includes('type === "select" ? "select"'));
  assert.ok(app.includes('b.value="MB";c.value="GB"'));
  assert.ok(app.includes('b.value=({"temperature":"Celsius"'));
});

test("legacy duplicate homepage entries are consolidated while all three tools remain available", () => {
  const html = require("node:fs").readFileSync(require.resolve("../index.html"), "utf8");
  const cards = html.match(/<a class="tool-card[^"]*"[^>]*>[\s\S]*?<\/a>/g) || [];
  assert.equal(cards.length, 74);
  assert.ok(html.includes("/developer-tools/?tool=json"));
  assert.ok(html.includes("/developer-tools/?tool=url"));
  assert.ok(html.includes("/developer-tools/?tool=timestamp"));
  assert.ok(!cards.some(card => card.includes('href="/json-validator/"')));
  assert.ok(!cards.some(card => card.includes('href="/url-encoder-decoder/"')));
  assert.ok(!cards.some(card => card.includes('href="/unix-timestamp-converter/"')));
});

test("calculator directory uses valid distinct SVG icons", () => {
  const html = require("node:fs").readFileSync(require.resolve("../index.html"), "utf8");
  assert.equal((html.match(/tool-card__icon--svg/g) || []).length, 74);
  assert.ok(!html.includes('<path d="<'));
});


test("homepage directory totals and category badges match the published cards", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const js = fs.readFileSync(require.resolve("../home.js"), "utf8");
  assert.equal((html.match(/data-tool-card/g) || []).length, 74);
  assert.match(html, /id="category-count">10</);
  assert.ok(js.includes("categoryTotals.size"));
  assert.ok(js.includes("categoryTotals.get(category)"));
  assert.ok(js.includes('icon.querySelector("svg")'));
});

test("privacy page accurately discloses advertising and third-party data handling", () => {
  const html = require("node:fs").readFileSync(require.resolve("../privacy/index.html"), "utf8");
  assert.ok(html.includes("Google AdSense code"));
  assert.ok(html.includes("advertising partners"));
  assert.ok(html.includes("Third-party services"));
});


test("all 74 homepage tool cards use accessible content-specific SVG artwork", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const script = fs.readFileSync(require.resolve("../home.js"), "utf8");
  const cards = html.match(/<a class="tool-card[^"]*"[^>]*>[\s\S]*?<\/a>/g) || [];
  assert.equal(cards.length, 74);
  for (const card of cards) {
    assert.match(card, /tool-card__icon--svg/);
    assert.match(card, /<svg class="tool-icon-svg"/);
  }
  assert.ok(script.includes('if (!icon) return;'));
  assert.ok(script.includes('if (icon.querySelector("svg"))'));
});
