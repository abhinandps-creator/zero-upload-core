"use strict";

(async () => {
  const root = document.getElementById("tool");
  const status = document.getElementById("status");
  if (!root) return;
  let core = window.ZeroUploadCore;
  if (!core) {
    try {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/tool-core.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("The local tool engine could not be loaded."));
        document.head.append(script);
      });
      core = window.ZeroUploadCore;
    } catch (error) {
      if (status) status.textContent = error.message;
      return;
    }
  }
  if (!core) {
    if (status) status.textContent = "The local tool engine is unavailable. Refresh this page and try again.";
    return;
  }

  const order = ["json", "base64", "url", "jwt", "uuid", "hash", "password", "regex", "color", "html", "timestamp", "lorem", "slug", "diff", "csv"];
  const labels = {
    json: "JSON formatter and validator",
    base64: "Base64 encoder and decoder",
    url: "URL encoder and decoder",
    jwt: "JWT payload decoder",
    uuid: "UUID v4 generator",
    hash: "SHA hash generator",
    password: "Secure password generator",
    regex: "Regular expression tester",
    color: "HEX, RGB and HSL color converter",
    html: "HTML entity encoder and decoder",
    timestamp: "Unix timestamp converter",
    lorem: "Lorem Ipsum generator",
    slug: "URL slug generator",
    diff: "Text comparison",
    csv: "CSV to JSON preview"
  };
  const help = {
    json: "Paste JSON to format it with readable indentation and check whether its syntax is valid.",
    base64: "Encode UTF-8 text as Base64 or decode Base64 back into text. Base64 is not encryption.",
    url: "Encode or decode a single URL component or query value. Do not encode a complete URL with its structural separators.",
    jwt: "Inspect a JWT header and payload. This tool does not verify the signature or confirm that the claims are trustworthy.",
    uuid: "Create a random version 4 UUID using your browser's cryptographic random-number generator.",
    hash: "Create a SHA-256, SHA-384 or SHA-512 digest from text. Hashing is not encryption.",
    password: "Generate a password locally using browser cryptography. Save it in a password manager before leaving the page.",
    regex: "Enter a regular expression and test text. The expression runs in a short-lived worker with a time limit.",
    color: "Convert a HEX, RGB or HSL colour value into the other two formats.",
    html: "Encode special characters for HTML text or decode HTML entities into readable characters.",
    timestamp: "Convert a Unix timestamp in seconds or milliseconds into a UTC date and time.",
    lorem: "Create placeholder paragraphs for page layouts, prototypes and mockups.",
    slug: "Turn a heading or phrase into a lowercase, URL-friendly slug.",
    diff: "Compare two text blocks line by line and inspect added or removed lines.",
    csv: "Preview CSV rows as a JSON array. The first row supplies the property names."
  };
  const examples = {
    json: '{"name":"Asha","active":true,"items":[1,2,3]}',
    base64: "Hello, ZeroUpload! ✓",
    url: "Hello world & more",
    jwt: "Paste a JWT with three dot-separated parts.",
    hash: "The quick brown fox jumps over the lazy dog",
    color: "#315ce8",
    html: "<p>Tom & Jane's café</p>",
    timestamp: String(Math.floor(Date.now() / 1000)),
    lorem: "3",
    slug: "A beginner's guide to clean URLs",
    csv: 'name,city\nAsha,"Kochi, India"\nSam,London'
  };

  const element = (tag, className, text) => {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text !== undefined) result.textContent = text;
    return result;
  };
  const iconSvg = name => {
    const paths = {
      calculate: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="8" y="7" width="8" height="3" rx="1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
      copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
      reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
      sample: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
      tool: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/>'
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths[name] || paths.tool;
    return svg;
  };
  const button = (text, secondary) => {
    const result = element("button", secondary ? "btn secondary" : "btn");
    result.type = "button";
    const iconName = /calculate/i.test(text) ? "calculate" : /copy/i.test(text) ? "copy" : /download|export/i.test(text) ? "download" : /reset|clear/i.test(text) ? "reset" : /example|sample/i.test(text) ? "sample" : "tool";
    const icon = element("span", "btn__icon");
    icon.append(iconSvg(iconName));
    icon.setAttribute("aria-hidden", "true");
    result.append(icon, element("span", "", text));
    return result;
  };
  const field = (labelText, id, type, value) => {
    const wrapper = element("div", "field");
    const label = element("label", "", labelText);
    label.htmlFor = id;
    const input = document.createElement(type || "textarea");
    input.id = id;
    if (type === "number") input.type = "number";
    if (value !== undefined) input.value = value;
    wrapper.append(label, input);
    return { wrapper, input };
  };
  const setStatus = message => { if (status) status.textContent = message; };
  const copyText = async value => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied to clipboard.");
    } catch {
      setStatus("Clipboard access is unavailable. Select the output and copy it manually.");
    }
  };
  const downloadText = (value, filename) => {
    const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  function decodeJwt(value) {
    const parts = value.trim().split(".");
    if (parts.length !== 3) throw new Error("A JWT must contain three dot-separated parts.");
    const header = JSON.parse(core.decodeBase64Utf8(parts[0]));
    const payload = JSON.parse(core.decodeBase64Utf8(parts[1]));
    return JSON.stringify({
      header,
      payload,
      securityNote: "The signature was not verified. Do not treat decoded claims as trusted."
    }, null, 2);
  }

  function encodeHtml(value) {
    return value.replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function decodeHtml(value) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = value;
    return textarea.value;
  }

  function compareLines(left, right) {
    const a = left.split(/\r?\n/);
    const b = right.split(/\r?\n/);
    if (a.length * b.length > 1000000) {
      throw new Error("For performance, compare text blocks with fewer than 1,000 lines each.");
    }
    const width = b.length + 1;
    const matrix = new Uint32Array((a.length + 1) * width);
    for (let row = a.length - 1; row >= 0; row -= 1) {
      for (let column = b.length - 1; column >= 0; column -= 1) {
        matrix[row * width + column] = a[row] === b[column]
          ? matrix[(row + 1) * width + column + 1] + 1
          : Math.max(matrix[(row + 1) * width + column], matrix[row * width + column + 1]);
      }
    }
    const output = [];
    let row = 0;
    let column = 0;
    while (row < a.length && column < b.length) {
      if (a[row] === b[column]) {
        output.push("  " + a[row]);
        row += 1;
        column += 1;
      } else if (matrix[(row + 1) * width + column] >= matrix[row * width + column + 1]) {
        output.push("- " + a[row++]);
      } else {
        output.push("+ " + b[column++]);
      }
    }
    while (row < a.length) output.push("- " + a[row++]);
    while (column < b.length) output.push("+ " + b[column++]);
    return output.join("\n") || "No differences.";
  }

  function runRegex(pattern, flags, text) {
    if (pattern.length > 250 || text.length > 20000) {
      return Promise.reject(new Error("Keep the pattern under 250 characters and the test text under 20,000 characters."));
    }
    if (!window.Worker || !window.Blob || !window.URL.createObjectURL) {
      return Promise.reject(new Error("This browser does not support the isolated regular-expression tester."));
    }
    const workerSource = [
      '"use strict";',
      "self.onmessage = function (event) {",
      "  try {",
      "    const data = event.data;",
      "    const flags = Array.from(new Set((data.flags || '').replace(/g/g, '') + 'g')).join('');",
      "    const expression = new RegExp(data.pattern, flags);",
      "    const matches = [];",
      "    let match;",
      "    while ((match = expression.exec(data.text)) !== null && matches.length < 200) {",
      "      matches.push({ match: match[0], index: match.index, groups: Array.from(match).slice(1) });",
      "      if (match[0] === '') expression.lastIndex += 1;",
      "    }",
      "    self.postMessage({ ok: true, matches: matches });",
      "  } catch (error) { self.postMessage({ ok: false, error: error.message }); }",
      "};"
    ].join("\n");
    const url = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
    const worker = new Worker(url);
    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        worker.terminate();
        URL.revokeObjectURL(url);
        reject(new Error("The expression took too long. Try a simpler pattern or shorter test text."));
      }, 1200);
      worker.onmessage = event => {
        window.clearTimeout(timeout);
        worker.terminate();
        URL.revokeObjectURL(url);
        if (event.data.ok) resolve(event.data.matches);
        else reject(new Error(event.data.error));
      };
      worker.onerror = () => {
        window.clearTimeout(timeout);
        worker.terminate();
        URL.revokeObjectURL(url);
        reject(new Error("The regular expression could not be tested."));
      };
      worker.postMessage({ pattern, flags, text });
    });
  }

  // Keep the action registry beside the actual implementations. These are
  // browser-only utilities and do not depend on a server-provided tool list.
  const tools = order.map(id => ({ id, title: labels[id] }));
  const byId = new Map(tools.map(item => [item.id, item]));

  const requested = document.body.dataset.toolAction || new URLSearchParams(location.search).get("tool") || "json";
  const dedicated = Boolean(document.body.dataset.toolAction);
  const selectorField = element("div", "field");
  const selectorLabel = element("label", "", "Choose a developer tool");
  selectorLabel.htmlFor = "developer-action";
  const selector = document.createElement("select");
  selector.id = "developer-action";
  tools.forEach(tool => {
    const option = element("option", "", tool.title);
    option.value = tool.id;
    selector.append(option);
  });
  selectorField.append(selectorLabel, selector);
  selectorField.hidden = dedicated;
  root.append(selectorField);

  const explanation = element("p", "tool-help");
  root.append(explanation);

  const modeField = field("Operation", "developer-mode", "select");
  ["encode", "decode"].forEach(value => {
    const option = element("option", "", value === "encode" ? "Encode" : "Decode");
    option.value = value;
    modeField.input.append(option);
  });
  root.append(modeField.wrapper);

  const algorithmField = field("Hash algorithm", "hash-algorithm", "select");
  ["SHA-256", "SHA-384", "SHA-512"].forEach(value => {
    const option = element("option", "", value);
    option.value = value;
    algorithmField.input.append(option);
  });
  root.append(algorithmField.wrapper);

  const lengthField = field("Length or paragraph count", "developer-length", "number", "24");
  lengthField.input.min = "1";
  lengthField.input.max = "128";
  root.append(lengthField.wrapper);

  const patternField = field("Regular expression", "regex-pattern", "text", "\\b[A-Z][a-z]+\\b");
  const flagsField = field("Flags", "regex-flags", "text", "g");
  root.append(patternField.wrapper, flagsField.wrapper);

  const inputField = field("Input", "developer-input", "textarea", "");
  inputField.input.rows = 8;
  inputField.input.spellcheck = false;
  inputField.input.classList.add("code-input");
  root.append(inputField.wrapper);

  const compareField = field("Second text", "developer-compare", "textarea", "");
  compareField.input.rows = 8;
  compareField.input.classList.add("code-input");
  root.append(compareField.wrapper);

  const outputField = field("Output", "developer-output", "textarea", "");
  outputField.input.rows = 8;
  outputField.input.readOnly = true;
  outputField.input.classList.add("code-input", "output-input");
  root.append(outputField.wrapper);

  const controls = element("div", "actions");
  const exampleButton = button("Load example", true);
  const runButton = button("Run tool");
  const copyButton = button("Copy output", true);
  const downloadButton = button("Download output", true);
  const clearButton = button("Clear", true);
  controls.append(exampleButton, runButton, copyButton, downloadButton, clearButton);
  root.append(controls);

  let currentAction = "json";

  function updateControls(action) {
    modeField.wrapper.hidden = !["base64", "url", "html"].includes(action);
    algorithmField.wrapper.hidden = action !== "hash";
    lengthField.wrapper.hidden = !["password", "lorem"].includes(action);
    patternField.wrapper.hidden = action !== "regex";
    flagsField.wrapper.hidden = action !== "regex";
    compareField.wrapper.hidden = action !== "diff";
    inputField.wrapper.hidden = action === "uuid";
    inputField.wrapper.querySelector("label").textContent = action === "regex" ? "Text to test" : "Input";
    inputField.input.placeholder = ({
      json: '{"name":"Asha","active":true}',
      base64: "Hello, ZeroUpload! ✓",
      url: "Hello world & more",
      jwt: "Paste a JWT with header.payload.signature",
      hash: "Enter the text you want to hash.",
      regex: "Paste text to test against your expression.",
      color: "#315ce8, rgb(49, 92, 232) or hsl(228, 80%, 55%)",
      html: "<p>Tom & Jane's café</p>",
      timestamp: String(Math.floor(Date.now() / 1000)),
      lorem: "Choose the paragraph count above.",
      slug: "A beginner's guide to clean URLs",
      diff: "Paste the first version here.",
      csv: 'name,city\nAsha,"Kochi, India"\nSam,London'
    })[action] || "Enter or paste your input here…";
    if (action === "regex") patternField.input.value = "\\b[A-Z][a-z]+\\b";
    if (action === "password") lengthField.input.value = "24";
    if (action === "lorem") lengthField.input.value = "3";
    explanation.textContent = help[action];
    outputField.input.value = "";
  }

  function selectAction(action) {
    currentAction = byId.has(action) ? action : "json";
    selector.value = currentAction;
    updateControls(currentAction);
    setStatus("Ready. " + help[currentAction]);
  }

  selector.addEventListener("change", () => {
    inputField.input.value = "";
    compareField.input.value = "";
    outputField.input.value = "";
    selectAction(selector.value);
  });

  modeField.input.addEventListener("change", () => {
    setStatus(modeField.input.value === "encode" ? "Encode mode selected." : "Decode mode selected.");
  });

  exampleButton.addEventListener("click", () => {
    const example = examples[currentAction];
    if (currentAction === "regex") {
      patternField.input.value = "([A-Z][a-z]+)";
      flagsField.input.value = "g";
      inputField.input.value = "Asha met Sam in London.";
    } else if (currentAction === "diff") {
      inputField.input.value = "ZeroUpload makes useful tools.";
      compareField.input.value = "ZeroUpload makes simple, useful tools.";
    } else if (example !== undefined) {
      inputField.input.value = example;
    }
    if (currentAction === "password") lengthField.input.value = "24";
    if (currentAction === "lorem") lengthField.input.value = "3";
    outputField.input.value = "";
    setStatus("Example loaded. Select Run tool to see the result.");
  });

  runButton.addEventListener("click", async () => {
    runButton.disabled = true;
    setStatus("Working locally in your browser…");
    try {
      const input = inputField.input.value;
      let output = "";
      switch (currentAction) {
        case "json":
          output = JSON.stringify(JSON.parse(input), null, 2);
          break;
        case "base64":
          output = modeField.input.value === "encode" ? core.encodeBase64Utf8(input) : core.decodeBase64Utf8(input);
          break;
        case "url":
          output = modeField.input.value === "encode" ? encodeURIComponent(input) : decodeURIComponent(input);
          break;
        case "jwt":
          output = decodeJwt(input);
          break;
        case "uuid":
          output = core.uuidV4();
          break;
        case "hash": {
          if (!window.crypto || !crypto.subtle) throw new Error("Secure Web Crypto hashing is not available in this browser.");
          const digest = await crypto.subtle.digest(algorithmField.input.value, new TextEncoder().encode(input));
          output = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
          break;
        }
        case "password":
          output = core.generatePassword(Number(lengthField.input.value));
          break;
        case "regex": {
          const matches = await runRegex(patternField.input.value, flagsField.input.value, input);
          output = matches.length ? matches.map(match => JSON.stringify(match)).join("\n") : "No matches found.";
          if (matches.length === 200) output += "\n\nShowing the first 200 matches.";
          break;
        }
        case "color":
          output = JSON.stringify(core.normalizeColor(input), null, 2);
          break;
        case "html":
          output = modeField.input.value === "encode" ? encodeHtml(input) : decodeHtml(input);
          break;
        case "timestamp": {
          if (!input.trim()) throw new Error("Enter a Unix timestamp.");
          const numeric = Number(input.trim());
          if (!Number.isFinite(numeric)) throw new Error("Enter a valid Unix timestamp.");
          const date = new Date(Math.abs(numeric) < 1e12 ? numeric * 1000 : numeric);
          if (Number.isNaN(date.getTime())) throw new Error("The timestamp is outside the supported date range.");
          output = date.toISOString() + "\nUnix seconds: " + Math.floor(date.getTime() / 1000) + "\nUnix milliseconds: " + date.getTime();
          break;
        }
        case "lorem": {
          const count = Number(lengthField.input.value);
          if (!Number.isInteger(count) || count < 1 || count > 30) throw new Error("Choose a paragraph count from 1 to 30.");
          const paragraph = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae justo sed arcu feugiat pretium. Donec at nibh vel lorem consequat malesuada.";
          output = Array.from({ length: count }, () => paragraph).join("\n\n");
          break;
        }
        case "slug":
          output = input.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          break;
        case "diff":
          output = compareLines(input, compareField.input.value);
          break;
        case "csv":
          output = core.csvToJson(input);
          break;
        default:
          throw new Error("Choose a supported developer utility.");
      }
      outputField.input.value = output;
      setStatus("Done. Your input was processed in this browser.");
    } catch (error) {
      outputField.input.value = "";
      setStatus(error.message || "The input could not be processed.");
    } finally {
      runButton.disabled = false;
    }
  });

  copyButton.addEventListener("click", () => {
    if (!outputField.input.value) return setStatus("Run the tool before copying an output.");
    copyText(outputField.input.value);
  });
  downloadButton.addEventListener("click", () => {
    if (!outputField.input.value) return setStatus("Run the tool before downloading an output.");
    downloadText(outputField.input.value, currentAction + "-result.txt");
    setStatus("Download created.");
  });
  clearButton.addEventListener("click", () => {
    inputField.input.value = "";
    compareField.input.value = "";
    outputField.input.value = "";
    patternField.input.value = "";
    flagsField.input.value = "g";
    setStatus("Cleared. Enter new content when you are ready.");
  });

  selectAction(requested);
})();