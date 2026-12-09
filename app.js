"use strict";
// Monetag vignette: load once on pages that use the shared tool application.
(() => {
  if (document.querySelector('script[data-monetag-zone="12454894"]')) return;
  const s = document.createElement('script');
  s.dataset.monetagZone = '12454894';
  s.dataset.zone = '12454894';
  s.src = 'https://n6wxm.com/vignette.min.js';
  s.async = true;
  document.head.appendChild(s);
})();


(() => {
  const $ = selector => document.querySelector(selector);
  const root = $("#tool");
  const status = $("#status");
  const result = $("#result");
  let core = window.ZeroUploadCore;

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const report = message => {
    if (status) status.textContent = message;
  };

  const iconSvg = name => {
    const paths = {
      convert: '<path d="M4 7h15l-3-3"/><path d="m19 7-3 3"/><path d="M20 17H5l3 3"/><path d="m5 17 3-3"/>',
      calculate: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="8" y="7" width="8" height="3" rx="1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
      copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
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

  const makeButton = (label, secondary) => {
    const button = node("button", secondary ? "btn secondary" : "btn", "");
    button.type = "button";
    const iconName = /convert|resize|compress|crop/i.test(label) ? "convert"
      : /calculate/i.test(label) ? "calculate"
      : /download|export/i.test(label) ? "download"
      : /copy/i.test(label) ? "copy"
      : /clear|reset/i.test(label) ? "reset" : "tool";
    const icon = node("span", "btn__icon");
    icon.append(iconSvg(iconName));
    icon.setAttribute("aria-hidden", "true");
    button.append(icon, node("span", "", label));
    return button;
  };

  const makeField = (labelText, id, type, value, hint) => {
    const wrapper = node("div", "field");
    const label = node("label", "", labelText);
    label.htmlFor = id;
    const input = document.createElement(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
    input.id = id;
    if (type !== "textarea" && type !== "select") input.type = type || "text";
    if (value !== undefined) input.value = value;
    wrapper.append(label, input);
    if (hint) wrapper.append(node("p", "hint", hint));
    return { wrapper, input };
  };

  function fileMatchesAccept(file, accept) {
    if (!file || !accept) return Boolean(file);
    const rules = accept.split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    const name = String(file.name || "").toLowerCase();
    const type = String(file.type || "").toLowerCase();
    const imageExtensions = /\.(?:avif|bmp|gif|heic|heif|jfif|jpe?g|png|svg|tiff?|webp)$/i;
    return rules.some(rule => rule.startsWith(".")
      ? name.endsWith(rule)
      : rule.endsWith("/*")
        ? type.startsWith(rule.slice(0, -1)) || (rule === "image/*" && imageExtensions.test(name))
        : type === rule || (!type && rule.startsWith("image/") && imageExtensions.test(name)));
  }

  const formatBytes = bytes => bytes < 1024
    ? bytes + " B"
    : bytes < 1048576
      ? (bytes / 1024).toFixed(1) + " KB"
      : (bytes / 1048576).toFixed(2) + " MB";

  const safeFilename = filename => (filename || "file")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/^-+|-+$/g, "") || "file";

  function saveBlob(blob, filename, detail) {
    const url = URL.createObjectURL(blob);
    const link = node("a", "download-link", "Download " + filename);
    link.href = url;
    link.download = filename;
    link.addEventListener("click", () => window.setTimeout(() => URL.revokeObjectURL(url), 60000), { once: true });
    if (result) {
      result.hidden = false;
      result.replaceChildren(
        node("strong", "", "Your file is ready"),
        node("p", "result-detail", detail || ("Output size: " + formatBytes(blob.size))),
        link
      );
    } else {
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    report("Your download is ready. Keep the original until you have checked the result.");
  }

  function clearResult() {
    if (!result) return;
    result.hidden = true;
    result.replaceChildren();
  }

  async function readTextFile(file) {
    if (typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("The selected file could not be read."));
      reader.readAsText(file);
    });
  }

  async function loadImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("Your browser cannot decode this image format. HEIC/HEIF support varies by browser."));
        image.src = url;
      });
      if (!image.naturalWidth || !image.naturalHeight) throw new Error("The selected image has invalid dimensions.");
      if (image.naturalWidth * image.naturalHeight > 40000000) {
        throw new Error("This image exceeds the 40-megapixel processing limit. Resize it on your device and try again.");
      }
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function canvasBlob(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error("Your browser cannot create this output format."));
      }, mime, quality);
    });
  }

  function createCanvas(width, height, background) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: !background });
    if (!context) throw new Error("Image canvas processing is unavailable in this browser.");
    if (background) {
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
    }
    return { canvas, context };
  }

  function drawCenterCrop(image, width, height, background) {
    const pair = createCanvas(width, height, background || null);
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const sourceX = (image.naturalWidth - sourceWidth) / 2;
    const sourceY = (image.naturalHeight - sourceHeight) / 2;
    pair.context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
    return pair.canvas;
  }

  function addImagePicker(accept) {
    const drop = node("label", "drop-zone");
    drop.append(
      node("span", "drop-zone__icon", "↑"),
      node("strong", "", "Choose an image or drop it here"),
      node("span", "muted", "Your selected image stays in this browser.")
    );
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.className = "drop-zone__input";
    input.setAttribute("aria-label", "Choose an image file");
    drop.append(input);
    root.append(drop);

    const meta = node("p", "file-meta", "No file selected.");
    const preview = node("img", "preview");
    preview.alt = "Preview of the selected image";
    preview.hidden = true;
    root.append(meta, preview);

    let selectedFile = null;
    let previewUrl = null;
    let previewRequest = 0;

    async function renderSafePreview(file) {
      const requestId = ++previewRequest;
      preview.hidden = true;
      preview.removeAttribute("src");
      if (previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      previewUrl = null;

      try {
        let thumbnailUrl = null;
        if (typeof createImageBitmap === "function") {
          // Decode a bounded thumbnail to reduce memory pressure on mobile.
          const bitmap = await createImageBitmap(file, {
            resizeWidth: 960,
            resizeHeight: 960,
            resizeQuality: "high"
          });
          if (requestId !== previewRequest || selectedFile !== file) {
            bitmap.close();
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext("2d", { alpha: true });
          if (!context) {
            bitmap.close();
            throw new Error("Preview canvas is unavailable.");
          }
          context.drawImage(bitmap, 0, 0);
          bitmap.close();
          const thumbnail = await canvasBlob(canvas, "image/png");
          if (requestId !== previewRequest || selectedFile !== file) return;
          thumbnailUrl = URL.createObjectURL(thumbnail);
        } else {
          // Compatibility fallback for browsers without createImageBitmap.
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("The selected image could not be previewed."));
            reader.readAsDataURL(file);
          });
          if (requestId !== previewRequest || selectedFile !== file) return;
          thumbnailUrl = dataUrl;
        }

        if (requestId !== previewRequest || selectedFile !== file) {
          if (thumbnailUrl && thumbnailUrl.startsWith("blob:")) URL.revokeObjectURL(thumbnailUrl);
          return;
        }
        previewUrl = thumbnailUrl;
        preview.onload = () => {
          if (requestId === previewRequest && selectedFile === file) preview.hidden = false;
        };
        preview.onerror = () => {
          preview.hidden = true;
          preview.removeAttribute("src");
          if (previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
          previewUrl = null;
          meta.textContent = file.name + " · " + formatBytes(file.size) + " · Preview unavailable; conversion may still work";
        };
        preview.src = thumbnailUrl;
      } catch {
        if (requestId !== previewRequest || selectedFile !== file) return;
        preview.hidden = true;
        preview.removeAttribute("src");
        meta.textContent = file.name + " · " + formatBytes(file.size) + " · Preview unavailable; conversion may still work";
      }
    }

    function choose(file) {
      if (!file) return;
      if (file.size > 40 * 1024 * 1024) {
        selectedFile = null;
        previewRequest += 1;
        input.value = "";
        meta.textContent = "File is too large: " + formatBytes(file.size);
        preview.hidden = true;
        preview.onload = null;
        preview.onerror = null;
        preview.removeAttribute("src");
        if (previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        clearResult();
        report("Choose an image smaller than 40 MB to protect device memory.");
        return;
      }
      if (!fileMatchesAccept(file, accept)) {
        selectedFile = null;
        previewRequest += 1;
        input.value = "";
        meta.textContent = "Unsupported file: " + file.name;
        preview.hidden = true;
        preview.removeAttribute("src");
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        clearResult();
        report("Choose a supported image file. Accepted formats: " + accept + ".");
        return;
      }
      selectedFile = file;
      // Keep the actual file input in sync when DataTransfer is supported.
      try {
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
      } catch { /* selectedFile remains authoritative for drop-only browsers */ }
      clearResult();
      meta.textContent = file.name + " · " + formatBytes(file.size) + " · " + (file.type || "unknown format");
      if ((file.type || "").startsWith("image/") && !/\.hei[cf]$/i.test(file.name)) {
        renderSafePreview(file);
      } else {
        previewRequest += 1;
        preview.removeAttribute("src");
        preview.hidden = true;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      report("File selected. Choose the action below to continue.");
    }

    input.addEventListener("change", () => choose(input.files && input.files[0]));
    drop.addEventListener("dragover", event => {
      event.preventDefault();
      drop.classList.add("is-dragging");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("is-dragging"));
    drop.addEventListener("drop", event => {
      event.preventDefault();
      drop.classList.remove("is-dragging");
      const files = event.dataTransfer && event.dataTransfer.files;
      choose(files && files[0]);
    });

    return {
      input,
      get file() { return selectedFile; },
      clear() {
        selectedFile = null;
        previewRequest += 1;
        input.value = "";
        meta.textContent = "No file selected.";
        preview.hidden = true;
        preview.removeAttribute("src");
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        clearResult();
        report("Choose a file to begin.");
      }
    };
  }

  async function compressImage(image, targetBytes) {
    let width = image.naturalWidth;
    let height = image.naturalHeight;
    let quality = 0.9;
    let best = null;
    for (let attempt = 0; attempt < 36; attempt += 1) {
      const pair = createCanvas(width, height, "#ffffff");
      pair.context.drawImage(image, 0, 0, width, height);
      const blob = await canvasBlob(pair.canvas, "image/jpeg", quality);
      best = { blob, width, height, quality };
      if (blob.size <= targetBytes) break;
      if (quality > 0.48) {
        quality = Math.max(0.42, quality - 0.08);
      } else {
        const scale = 0.88;
        const nextWidth = Math.max(1, Math.floor(width * scale));
        const nextHeight = Math.max(1, Math.floor(height * scale));
        if (nextWidth === width && nextHeight === height) break;
        width = nextWidth;
        height = nextHeight;
        quality = 0.82;
      }
    }
    return best;
  }

  async function imageTool(tool) {
    const accepted = tool.kind === "heic"
      ? ".heic,.heif,image/heic,image/heif"
      : "image/*";
    const picker = addImagePicker(accepted);
    let targetInput = null;
    let preset = null;

    if (tool.kind === "compress") {
      const field = makeField("Target file size (KB)", "target-size", "number", String(tool.target || 50),
        "This is a target, not a promise. The result shows the actual file size.");
      field.input.min = "10";
      field.input.max = "10000";
      field.input.step = "5";
      targetInput = field.input;
      root.append(field.wrapper);
    }

    if (tool.kind === "passport") {
      const field = node("div", "field");
      const label = node("label", "", "Photo size preset");
      label.htmlFor = "photo-preset";
      preset = document.createElement("select");
      preset.id = "photo-preset";
      [
        ["413x531", "35 × 45 mm · 300 DPI"],
        ["600x600", "2 × 2 inches · 300 DPI"],
        ["472x590", "40 × 50 mm · 300 DPI"]
      ].forEach(([value, text]) => {
        const option = node("option", "", text);
        option.value = value;
        preset.append(option);
      });
      field.append(label, preset, node("p", "hint", "A centered crop is used. Check face position, background and the receiving authority's photo rules."));
      root.append(field);
    }

    const controls = node("div", "actions");
    const run = makeButton(tool.kind === "compress" ? "Compress image" : tool.kind === "passport" ? "Resize photo" : "Convert to " + tool.to);
    const clear = makeButton("Clear", true);
    controls.append(run, clear);
    root.append(controls);
    clear.addEventListener("click", () => picker.clear());

    run.addEventListener("click", async () => {
      const file = picker.file;
      if (!file) return report("Choose an image first.");
      if (tool.kind === "heic" && !/\.hei[cf]$/i.test(file.name) && !/hei[cf]/i.test(file.type)) {
        return report("Choose a HEIC or HEIF file for this converter.");
      }
      run.disabled = true;
      clearResult();
      report("Processing locally on this device…");

      try {
        const image = await loadImage(file);
        let blob;
        let filename;
        let detail;

        if (tool.kind === "compress") {
          const targetKb = Number(targetInput.value);
          if (!Number.isFinite(targetKb) || targetKb < 10 || targetKb > 10000) {
            throw new Error("Choose a target between 10 KB and 10,000 KB.");
          }
          const compressed = await compressImage(image, targetKb * 1024);
          blob = compressed.blob;
          filename = safeFilename(file.name) + "-compressed.jpg";
          detail = formatBytes(blob.size) + " · " + compressed.width + " × " + compressed.height + " px · " +
            (blob.size <= targetKb * 1024 ? "Target reached" : "Closest result found; target not reached");
        } else if (tool.kind === "passport") {
          const dimensions = preset.value.split("x").map(Number);
          const canvas = drawCenterCrop(image, dimensions[0], dimensions[1], "#ffffff");
          blob = await canvasBlob(canvas, "image/jpeg", 0.94);
          filename = safeFilename(file.name) + "-passport.jpg";
          detail = dimensions[0] + " × " + dimensions[1] + " pixels · Center crop · " + formatBytes(blob.size);
        } else if (tool.kind === "ico") {
          const canvas = drawCenterCrop(image, 32, 32, null);
          const png = await canvasBlob(canvas, "image/png");
          const pngBytes = new Uint8Array(await png.arrayBuffer());
          const bytes = new Uint8Array(22 + pngBytes.length);
          const view = new DataView(bytes.buffer);
          view.setUint16(0, 0, true);
          view.setUint16(2, 1, true);
          view.setUint16(4, 1, true);
          bytes[6] = 32;
          bytes[7] = 32;
          view.setUint16(10, 1, true);
          view.setUint16(12, 32, true);
          view.setUint32(14, pngBytes.length, true);
          view.setUint32(18, 22, true);
          bytes.set(pngBytes, 22);
          blob = new Blob([bytes], { type: "image/x-icon" });
          filename = safeFilename(file.name) + ".ico";
          detail = "Single 32 × 32 pixel icon · " + formatBytes(blob.size);
        } else {
          const background = tool.mime === "image/jpeg" ? "#ffffff" : null;
          const pair = createCanvas(image.naturalWidth, image.naturalHeight, background);
          pair.context.drawImage(image, 0, 0);
          blob = await canvasBlob(pair.canvas, tool.mime, 0.94);
          if (blob.type !== tool.mime) throw new Error("Your browser cannot encode " + tool.to + " images.");
          filename = safeFilename(file.name) + "." + tool.ext;
          detail = image.naturalWidth + " × " + image.naturalHeight + " pixels · " + formatBytes(blob.size);
        }

        saveBlob(blob, filename, detail);
      } catch (error) {
        report(error.message || "The image could not be processed. Try another file or browser.");
      } finally {
        run.disabled = false;
      }
    });
  }

  function addCopyButton(getValue, label) {
    const copy = makeButton(label || "Copy result", true);
    copy.addEventListener("click", async () => {
      const value = getValue();
      if (!value) return report("There is no result to copy yet.");
      try {
        await navigator.clipboard.writeText(value);
        report("Copied to clipboard.");
      } catch {
        report("Clipboard access is unavailable. Select the result and copy it manually.");
      }
    });
    root.append(copy);
  }

  function unitTool(tool) {
    const field = makeField("Value in " + tool.from, "unit-value", "number", "1", "Enter a whole number or decimal. The result updates as you type.");
    field.input.step = "any";
    field.input.inputMode = "decimal";
    root.append(field.wrapper);
    const output = node("div", "result");
    output.append(node("strong", "", "Converted value"));
    const value = node("output", "conversion-value", "");
    value.setAttribute("aria-live", "polite");
    output.append(value, node("p", "muted", "Formula: " + tool.formula));
    root.append(output);
    const update = () => {
      const text = field.input.value.trim();
      if (!text) { value.textContent = "Enter a value to see the result."; return; }
      const number = Number(text);
      if (!Number.isFinite(number)) { value.textContent = "Enter a valid number."; return; }
      value.textContent = (number * tool.factor).toLocaleString(undefined, { maximumFractionDigits: tool.precision || 6 }) + " " + tool.to;
    };
    field.input.addEventListener("input", update);
    update();
    addCopyButton(() => value.textContent.replace("Enter a value to see the result.", "").trim());
  }

  function jsonCsvTool(tool) {
    const jsonToCsv = tool.mode === "json-to-csv";
    const input = makeField("Paste " + (jsonToCsv ? "JSON" : "CSV"), "data-input", "textarea",
      jsonToCsv ? '[{"name":"Asha","city":"Kochi"},{"name":"Sam","city":"London"}]' : 'name,city\nAsha,Kochi\nSam,London',
      "You can paste data or open a local " + (jsonToCsv ? ".json" : ".csv") + " file. Processing stays in this browser.");
    input.input.spellcheck = false;
    root.append(input.wrapper);

    const fileField = node("div", "field");
    const fileLabel = node("label", "", "Or choose a local file");
    fileLabel.htmlFor = "data-file";
    const filePicker = document.createElement("input");
    filePicker.id = "data-file";
    filePicker.type = "file";
    filePicker.accept = jsonToCsv ? ".json,application/json" : ".csv,text/csv";
    fileField.append(fileLabel, filePicker);
    root.append(fileField);
    filePicker.addEventListener("change", async () => {
      if (!filePicker.files || !filePicker.files[0]) return;
      const file = filePicker.files[0];
      if (file.size > 10 * 1024 * 1024) {
        filePicker.value = "";
        return report("Choose a data file smaller than 10 MB to keep processing responsive.");
      }
      if (!fileMatchesAccept(file, filePicker.accept)) {
        filePicker.value = "";
        return report("Choose a supported " + (jsonToCsv ? "JSON" : "CSV") + " file.");
      }
      try {
        input.input.value = await readTextFile(file);
        clearResult();
        report("File loaded. Select Convert when you are ready.");
      } catch (error) {
        report(error.message);
      }
    });

    const output = makeField("Converted result", "data-output", "textarea", "", "Review this output before importing it into another application.");
    output.input.readOnly = true;
    output.input.classList.add("output-input");
    root.append(output.wrapper);

    const controls = node("div", "actions");
    const convert = makeButton(jsonToCsv ? "Convert to CSV" : "Convert to JSON");
    const copy = makeButton("Copy result", true);
    const download = makeButton("Download result", true);
    controls.append(convert, copy, download);
    root.append(controls);
    let converted = "";

    convert.addEventListener("click", () => {
      try {
        converted = jsonToCsv ? core.jsonToCsv(input.input.value) : core.csvToJson(input.input.value);
        output.input.value = converted;
        clearResult();
        report("Conversion complete. Review the result before downloading.");
      } catch (error) {
        converted = "";
        output.input.value = "";
        report(error.message || "The data could not be converted.");
      }
    });
    copy.addEventListener("click", async () => {
      if (!converted) return report("Convert the data before copying.");
      try {
        await navigator.clipboard.writeText(converted);
        report("Copied the converted data.");
      } catch {
        report("Clipboard unavailable. Select the output and copy it manually.");
      }
    });
    download.addEventListener("click", () => {
      if (!converted) return report("Convert the data before downloading.");
      const extension = jsonToCsv ? "csv" : "json";
      const mime = jsonToCsv ? "text/csv;charset=utf-8" : "application/json;charset=utf-8";
      saveBlob(new Blob([converted], { type: mime }), "zeroupload-result." + extension);
    });
  }

  function textTool(tool) {
    const urlMode = tool.mode === "url";
    const input = makeField("Input text", "text-input", "textarea",
      urlMode ? "Hello world & more" : "ZeroUpload ✓",
      urlMode ? "Encode one URL component or query value, not a complete URL." : "Base64 is encoding, not encryption.");
    const output = makeField("Output", "text-output", "textarea", "", "Your converted text appears here.");
    output.input.readOnly = true;
    output.input.classList.add("output-input");
    root.append(input.wrapper, output.wrapper);

    const controls = node("div", "actions");
    const encode = makeButton(urlMode ? "Encode component" : "Encode Base64");
    const decode = makeButton(urlMode ? "Decode component" : "Decode Base64", true);
    const copy = makeButton("Copy output", true);
    const download = makeButton("Download output", true);
    controls.append(encode, decode, copy, download);
    root.append(controls);
    let converted = "";

    const run = direction => {
      try {
        const source = input.input.value;
        converted = urlMode
          ? direction === "encode" ? encodeURIComponent(source) : decodeURIComponent(source)
          : direction === "encode" ? core.encodeBase64Utf8(source) : core.decodeBase64Utf8(source);
        output.input.value = converted;
        report(direction === "encode" ? "Encoded successfully." : "Decoded successfully.");
      } catch (error) {
        converted = "";
        output.input.value = "";
        report(error.message || "The input could not be converted.");
      }
    };
    encode.addEventListener("click", () => run("encode"));
    decode.addEventListener("click", () => run("decode"));
    copy.addEventListener("click", async () => {
      if (!converted) return report("Convert the text before copying.");
      try {
        await navigator.clipboard.writeText(converted);
        report("Copied output.");
      } catch {
        report("Clipboard unavailable. Select the output and copy it manually.");
      }
    });
    download.addEventListener("click", () => {
      if (!converted) return report("Convert the text before downloading.");
      saveBlob(new Blob([converted], { type: "text/plain;charset=utf-8" }), "zeroupload-output.txt");
    });
  }

  function timezoneTool() {
    const nowIst = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
    const field = makeField("Date and time in India Standard Time", "ist-time", "datetime-local", nowIst,
      "IST is UTC+05:30. Choose the date as well as the time to handle US daylight-saving changes.");
    root.append(field.wrapper);

    const resultBox = node("div", "result");
    resultBox.append(node("strong", "", "Eastern Time result"));
    const output = node("output", "conversion-value", "Choose a date and select Convert.");
    output.setAttribute("aria-live", "polite");
    const note = node("p", "muted", "");
    resultBox.append(output, note);
    root.append(resultBox);

    const run = makeButton("Convert to Eastern Time");
    root.append(run);
    run.addEventListener("click", () => {
      if (!field.input.value) return report("Choose a date and time first.");
      const date = new Date(field.input.value + ":00+05:30");
      if (Number.isNaN(date.getTime())) return report("Enter a valid date and time.");
      output.textContent = new Intl.DateTimeFormat("en-US", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit", timeZone: "America/New_York", timeZoneName: "short"
      }).format(date);
      note.textContent = "The result uses New York's date-specific EST or EDT offset.";
      report("Converted using the browser's time-zone database.");
    });
  }

  function timestampTool() {
    const modeWrapper = node("div", "field");
    const modeLabel = node("label", "", "Conversion direction");
    modeLabel.htmlFor = "timestamp-mode";
    const mode = document.createElement("select");
    mode.id = "timestamp-mode";
    [["to-date", "Unix timestamp → readable date"], ["to-timestamp", "Date and time → Unix timestamp"]].forEach(([value, text]) => {
      const option = node("option", "", text);
      option.value = value;
      mode.append(option);
    });
    modeWrapper.append(modeLabel, mode);
    root.append(modeWrapper);

    const value = makeField("Timestamp or date and time", "timestamp-value", "text",
      String(Math.floor(Date.now() / 1000)),
      "Choose seconds or milliseconds when converting a number. A date input uses your browser's local time zone.");
    root.append(value.wrapper);

    const unitWrapper = node("div", "field");
    const unitLabel = node("label", "", "Timestamp unit");
    unitLabel.htmlFor = "timestamp-unit";
    const unit = document.createElement("select");
    unit.id = "timestamp-unit";
    [["seconds", "Seconds"], ["milliseconds", "Milliseconds"]].forEach(([id, label]) => {
      const option = node("option", "", label);
      option.value = id;
      unit.append(option);
    });
    unitWrapper.append(unitLabel, unit);
    root.append(unitWrapper);

    const resultBox = node("div", "result");
    const output = node("output", "conversion-value", "Your result will appear here.");
    output.setAttribute("aria-live", "polite");
    resultBox.append(output);
    root.append(resultBox);

    mode.addEventListener("change", () => {
      value.input.type = mode.value === "to-date" ? "text" : "datetime-local";
      value.input.value = mode.value === "to-date"
        ? String(Math.floor(Date.now() / 1000))
        : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      unitWrapper.hidden = mode.value !== "to-date";
    });
    const run = makeButton("Convert timestamp");
    root.append(run);
    run.addEventListener("click", () => {
      try {
        let date;
        if (mode.value === "to-date") {
          const numeric = Number(value.input.value.trim());
          if (!value.input.value.trim() || !Number.isFinite(numeric)) throw new Error("Enter a valid Unix timestamp.");
          date = new Date(unit.value === "seconds" ? numeric * 1000 : numeric);
        } else {
          date = new Date(value.input.value);
        }
        if (Number.isNaN(date.getTime())) throw new Error("The date is outside the supported range.");
        output.textContent = mode.value === "to-date"
          ? date.toISOString() + "\nUnix seconds: " + Math.floor(date.getTime() / 1000) + "\nUnix milliseconds: " + date.getTime()
          : (unit.value === "seconds" ? Math.floor(date.getTime() / 1000) : date.getTime()) + " " + unit.value + "\nUTC: " + date.toISOString();
        report("Conversion complete.");
      } catch (error) {
        report(error.message);
      }
    });
    mode.dispatchEvent(new Event("change"));
  }


  function imageEditTool(tool) {
    const label=node("label","drop-zone");
    label.append(node("strong","","Choose an image (PNG, JPG or WEBP)"));
    const file=document.createElement("input");file.type="file";file.accept="image/*";label.append(file);root.append(label);
    const note=node("p","muted","Image editing runs locally in your browser. Large images may use significant device memory.");root.append(note);
    let image=null, source=null, rotation=0, flipX=false, flipY=false;
    file.addEventListener("change",async()=>{image=null;source=file.files&&file.files[0];if(!source)return;try{image=await loadImage(source);note.textContent=source.name+" · "+image.naturalWidth+" × "+image.naturalHeight+" px";report("Image ready.");}catch(e){report(e.message);}});
    const field=(labelText,id,value)=>{const f=makeField(labelText,id,"number",value);root.append(f.wrapper);return f.input;};
    if(tool.mode==="crop"){
      const w=field("Crop width (pixels)","crop-width",""),h=field("Crop height (pixels)","crop-height",""),x=field("Left offset (pixels)","crop-left","0"),y=field("Top offset (pixels)","crop-top","0");
      const run=makeButton("Crop and download");root.append(run);
      run.addEventListener("click",async()=>{if(!image)return report("Choose an image first.");const W=Number(w.value),H=Number(h.value),X=Number(x.value),Y=Number(y.value);if(![W,H,X,Y].every(Number.isFinite)||!Number.isInteger(W)||!Number.isInteger(H)||W<1||H<1||X<0||Y<0||X+W>image.naturalWidth||Y+H>image.naturalHeight)return report("Enter integer crop dimensions inside the original image.");const c=document.createElement("canvas");c.width=W;c.height=H;c.getContext("2d").drawImage(image,X,Y,W,H,0,0,W,H);try{saveBlob(await canvasBlob(c,"image/png"),safeFilename(source.name)+"-crop.png");}catch(e){report(e.message);}});
    } else if(tool.mode==="rotate"){
      const status=node("p","muted","Rotation: 0° · horizontal flip off · vertical flip off");root.append(status);
      const rotate=makeButton("Rotate clockwise"),back=makeButton("Rotate counterclockwise",true),fx=makeButton("Flip horizontal",true),fy=makeButton("Flip vertical",true),save=makeButton("Download edited image");
      root.append(rotate,back,fx,fy,save);
      const update=()=>status.textContent="Rotation: "+rotation+"° · horizontal flip "+(flipX?"on":"off")+" · vertical flip "+(flipY?"on":"off");
      rotate.addEventListener("click",()=>{rotation=(rotation+90)%360;update();});back.addEventListener("click",()=>{rotation=(rotation+270)%360;update();});fx.addEventListener("click",()=>{flipX=!flipX;update();});fy.addEventListener("click",()=>{flipY=!flipY;update();});
      save.addEventListener("click",async()=>{if(!image)return report("Choose an image first.");const swap=rotation%180!==0,W=swap?image.naturalHeight:image.naturalWidth,H=swap?image.naturalWidth:image.naturalHeight,c=document.createElement("canvas");c.width=W;c.height=H;const ctx=c.getContext("2d");ctx.translate(W/2,H/2);ctx.rotate(rotation*Math.PI/180);ctx.scale(flipX?-1:1,flipY?-1:1);ctx.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);try{saveBlob(await canvasBlob(c,"image/png"),safeFilename(source.name)+"-edited.png");}catch(e){report(e.message);}});
    } else {
      const text=makeField("Watermark text","watermark-text","text","© ZeroUpload"),size=field("Font size (pixels)","watermark-size","36"),opacity=field("Opacity percent","watermark-opacity","45");
      root.append(text.wrapper);
      const position=document.createElement("select");[["center","Center"],["bottom-right","Bottom right"],["bottom-left","Bottom left"],["top-right","Top right"],["top-left","Top left"]].forEach(([v,l])=>{const o=node("option","",l);o.value=v;position.append(o);});const pf=node("div","field");pf.append(node("label","","Position"),position);root.append(pf);
      const run=makeButton("Apply watermark and download");root.append(run);
      run.addEventListener("click",async()=>{if(!image)return report("Choose an image first.");const s=Number(size.value),o=Number(opacity.value);if(!text.input.value.trim()||s<8||s>300||o<0||o>100)return report("Enter watermark text, font size 8–300 and opacity 0–100.");const c=document.createElement("canvas");c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext("2d");ctx.drawImage(image,0,0);ctx.font="bold "+s+"px system-ui";ctx.textBaseline="middle";const pad=s,tw=ctx.measureText(text.input.value).width;let X=pad,Y=pad+s/2;if(position.value.includes("right"))X=c.width-pad-tw;if(position.value.includes("bottom"))Y=c.height-pad-s/2;if(position.value==="center"){X=(c.width-tw)/2;Y=c.height/2;}ctx.globalAlpha=o/100;ctx.fillStyle="#fff";ctx.shadowColor="#000";ctx.shadowBlur=3;ctx.fillText(text.input.value,X,Y);try{saveBlob(await canvasBlob(c,"image/png"),safeFilename(source.name)+"-watermarked.png");}catch(e){report(e.message);}});
    }
  }

  function imageBase64Tool(){
    const f=node("div","field"),l=node("label","","Choose image"),input=document.createElement("input");input.type="file";input.accept="image/*";f.append(l,input);root.append(f);
    const output=makeField("Base64 data URL","data-url","textarea","","Output appears after choosing an image.");output.input.readOnly=true;root.append(output.wrapper);let value="";
    input.addEventListener("change",()=>{const file=input.files&&input.files[0];value="";output.input.value="";if(!file)return;if(file.size>5*1024*1024)return report("Choose an image under 5 MB.");const reader=new FileReader();reader.onload=()=>{value=String(reader.result||"");output.input.value=value;report("Image data URL created locally.");};reader.onerror=()=>report("Could not read this image.");reader.readAsDataURL(file);});
    const copy=makeButton("Copy data URL",true),download=makeButton("Download text");root.append(copy,download);
    copy.addEventListener("click",async()=>{if(!value)return report("Choose an image first.");try{await navigator.clipboard.writeText(value);report("Copied data URL.");}catch{report("Select the output and copy it manually.");}});
    download.addEventListener("click",()=>{if(!value)return report("Choose an image first.");saveBlob(new Blob([value],{type:"text/plain;charset=utf-8"}),"image-data-url.txt");});
  }

  function textUtilityTool(tool){
    const mode=tool.mode,input=makeField("Input","utility-input","textarea",mode==="jsonvalidate"?'{"name":"ZeroUpload","active":true}':mode==="yaml"?"name: ZeroUpload\nactive: true\ncount: 52":"");
    input.input.spellcheck=false;input.input.classList.add("code-input");root.append(input.wrapper);
    const output=makeField("Output","utility-output","textarea","","Result appears here.");output.input.readOnly=true;output.input.classList.add("output-input","code-input");root.append(output.wrapper);
    let modeSelect=null,flag=null;
    if(mode==="case"){modeSelect=document.createElement("select");[["upper","UPPERCASE"],["lower","lowercase"],["title","Title Case"],["sentence","Sentence case"]].forEach(([v,l])=>{const o=node("option","",l);o.value=v;modeSelect.append(o);});const w=node("div","field");w.append(node("label","","Case style"),modeSelect);root.append(w);}
    if(mode==="dedupe"){flag=document.createElement("input");flag.type="checkbox";const l=node("label","","Ignore case");l.prepend(flag);root.append(l);}
    const run=makeButton("Run tool"),copy=makeButton("Copy output",true),download=makeButton("Download output",true);root.append(run,copy,download);let result="";
    run.addEventListener("click",()=>{const s=input.input.value;try{let out="";
      if(mode==="count"){const words=(s.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;out="Words: "+words+"\nCharacters: "+s.length+"\nCharacters (no spaces): "+s.replace(/\s/g,"").length+"\nSentences: "+(s.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[]).filter(x=>x.trim()).length+"\nParagraphs: "+(s.trim()?s.trim().split(/\n\s*\n/).length:0)+"\nEstimated reading time: "+Math.max(1,Math.ceil(words/200))+" min";}
      if(mode==="case"){out=s;if(modeSelect.value==="upper")out=s.toUpperCase();if(modeSelect.value==="lower")out=s.toLowerCase();if(modeSelect.value==="title")out=s.toLowerCase().replace(/\b\p{L}/gu,c=>c.toUpperCase());if(modeSelect.value==="sentence")out=s.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu,c=>c.toUpperCase());}
      if(mode==="dedupe"){const seen=new Set();out=s.split(/\r?\n/).filter(line=>{const key=flag.checked?line.toLowerCase():line;if(seen.has(key))return false;seen.add(key);return true;}).join("\n");}
      if(mode==="sort"){out=s.split(/\r?\n/).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"})).join("\n");}
      if(mode==="frequency"){const counts=new Map();for(const ch of s)counts.set(ch,(counts.get(ch)||0)+1);out=["Character,Count",...Array.from(counts).sort((a,b)=>b[1]-a[1]).map(([ch,n])=>JSON.stringify(ch)+","+n)].join("\n");}
      if(mode==="jsonvalidate"){out=JSON.stringify(JSON.parse(s),null,2);}
      if(mode==="htmlmin"){out=s.replace(/<!--[\s\S]*?-->/g,"").replace(/>\s+</g,"><").replace(/[ \t]{2,}/g," ").trim();}
      if(mode==="markdown"){const esc=x=>x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");out=s.split(/\r?\n/).map(line=>{const h=line.match(/^(#{1,6})\s+(.+)$/);return h?"<h"+h[1].length+">"+esc(h[2])+"</h"+h[1].length+">":line.trim()?"<p>"+esc(line)+"</p>":"";}).filter(Boolean).join("\n");}
      if(mode==="xml"){const doc=new DOMParser().parseFromString(s,"application/xml");const err=doc.querySelector("parsererror");if(err)throw new Error("Invalid XML: "+err.textContent.slice(0,250));out=new XMLSerializer().serializeToString(doc).replace(/></g,">\n<");}
      if(mode==="yaml"){const obj=Object.create(null);for(const line of s.split(/\r?\n/)){if(!line.trim()||/^\s*#/.test(line))continue;if(/^\s/.test(line)||/^\s*-/.test(line))throw new Error("Only flat YAML key-value mappings are supported; nested mappings and lists are not supported.");const m=line.match(/^([^:#][^:]*):(?:\s*(.*))?$/);if(!m)throw new Error("Invalid YAML mapping line: "+line);const key=m[1].trim(),raw=(m[2]||"").trim();if(!key||Object.prototype.hasOwnProperty.call(obj,key))throw new Error("YAML keys must be non-empty and unique.");let value=raw;if(raw==="true")value=true;else if(raw==="false")value=false;else if(raw==="null"||raw==="~")value=null;else if(/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw))value=Number(raw);else if((raw.startsWith('"')&&raw.endsWith('"'))||(raw.startsWith("'")&&raw.endsWith("'")))value=raw.slice(1,-1);obj[key]=value;}out=JSON.stringify(obj,null,2);}
      result=out;output.input.value=out;report("Done. Check the result before using it.");
    }catch(e){result="";output.input.value="";report(e.message||"Invalid input.");}});
    copy.addEventListener("click",async()=>{if(!result)return report("Run the tool first.");try{await navigator.clipboard.writeText(result);report("Copied output.");}catch{report("Select the output and copy manually.");}});
    download.addEventListener("click",()=>{if(!result)return report("Run the tool first.");saveBlob(new Blob([result],{type:"text/plain;charset=utf-8"}),"zeroupload-output."+ (tool.extension||"txt"));});
    if(mode==="count")input.input.addEventListener("input",()=>run.click());
  }

  function mathUtilityTool(tool){
    const mode=tool.mode;const add=(label,id,value,type)=>{const f=makeField(label,id,type||"number",value);root.append(f.wrapper);if(type!=="date"&&type!=="select")f.input.step="any";return f.input;};
    let a,b,c; 
    if(mode==="change"){a=add("Original value","a","100");b=add("New value","b","125");}
    if(mode==="average"||mode==="gpa")a=add(mode==="gpa"?"Grade points,credits per course (one per line)":"Numbers separated by comma or line break","a",mode==="gpa"?"4.0,3\n3.7,3\n3.3,4":"10,20,20,30","textarea");
    if(mode==="loan"){a=add("Maximum monthly payment","a","500");b=add("Annual interest rate (%)","b","8");c=add("Tenure in years","c","5");}
    if(mode==="fuel"){a=add("Distance (km)","a","250");b=add("Mileage (km per litre)","b","15");c=add("Fuel price per litre","c","105");}
    if(mode==="agedays"){a=add("Date of birth","a","2000-01-01","date");b=add("Calculate on","b",new Date().toISOString().slice(0,10),"date");}
    if(mode==="dateadd"){a=add("Start date","a",new Date().toISOString().slice(0,10),"date");b=add("Number of days to add (negative to subtract)","b","30");}
    if(["temperature","speed","volume","length","weight"].includes(mode)){a=add("Value","a","1");b=add("Input unit","b",({"temperature":"Celsius","speed":"km/h","volume":"litres","length":"metres","weight":"kilograms"})[mode],"select");const choices={temperature:["Celsius","Fahrenheit","Kelvin"],speed:["km/h","mph","m/s"],volume:["litres","millilitres","US gallons","US cups"],length:["metres","kilometres","centimetres","inches","feet","miles"],weight:["kilograms","grams","pounds","ounces"]}[mode];choices.forEach(v=>{const o=node("option","",v);o.value=v;b.append(o);});b.value=({"temperature":"Celsius","speed":"km/h","volume":"litres","length":"metres","weight":"kilograms"})[mode];}
    if(mode==="datasize"){a=add("Value","a","1");b=add("Input unit","b","MB","select");c=add("Output unit","c","GB","select");["B","KB","MB","GB","TB","KiB","MiB","GiB","TiB"].forEach(v=>{const o=node("option","",v);o.value=v;b.append(o.cloneNode(true));c.append(o);});b.value="MB";c.value="GB";}
    root.append(node("p","hint","All calculations happen locally. Use the same currency and units where applicable."));
    const output=node("output","conversion-value","Your result appears here.");output.setAttribute("aria-live","polite");const box=node("div","result");box.append(output);root.append(box);
    const run=makeButton("Calculate result"),copy=makeButton("Copy result",true);root.append(run,copy);let result="";
    const n=(field,label)=>{const v=Number(field.value);if(field.value.trim()===""||!Number.isFinite(v))throw new Error("Enter a valid "+label+".");return v;};
    run.addEventListener("click",()=>{try{let lines=[];const fmt=x=>Number(x.toFixed(8)).toLocaleString(undefined,{maximumFractionDigits:8});
      if(mode==="change"){const x=n(a,"original value"),y=n(b,"new value");if(x===0)throw new Error("Original value cannot be zero.");lines=["Absolute change: "+fmt(y-x),"Percentage change: "+fmt((y-x)/Math.abs(x)*100)+"%"];}
      if(mode==="average"){const xs=a.value.split(/[\s,]+/).filter(Boolean).map(Number);if(!xs.length||xs.some(x=>!Number.isFinite(x)))throw new Error("Enter a valid list of numbers.");const sorted=xs.slice().sort((x,y)=>x-y),mid=Math.floor(xs.length/2);lines=["Count: "+xs.length,"Mean: "+fmt(xs.reduce((x,y)=>x+y,0)/xs.length),"Median: "+fmt(xs.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2),"Minimum: "+fmt(sorted[0]),"Maximum: "+fmt(sorted.at(-1)),"Range: "+fmt(sorted.at(-1)-sorted[0])];}
      if(mode==="gpa"){const rows=a.value.split(/\r?\n/).filter(Boolean).map(x=>x.split(/[,\t ]+/).map(Number));if(!rows.length||rows.some(x=>x.length!==2||x.some(v=>!Number.isFinite(v)||v<0)))throw new Error("Enter grade points,credits on each line.");const credits=rows.reduce((s,x)=>s+x[1],0);if(!credits)throw new Error("Credits must be above zero.");lines=["Weighted GPA: "+fmt(rows.reduce((s,x)=>s+x[0]*x[1],0)/credits),"Total credits: "+fmt(credits)];}
      if(mode==="loan"){const p=n(a,"monthly payment"),annual=n(b,"rate"),years=n(c,"tenure");if(p<=0||annual<0||years<=0)throw new Error("Payment and tenure must be positive; rate cannot be negative.");const months=years*12,r=annual/1200,pv=r===0?p*months:p*(1-Math.pow(1+r,-months))/r;lines=["Estimated loan principal: "+fmt(pv),"Total payments: "+fmt(p*months),"Estimated interest: "+fmt(p*months-pv)];}
      if(mode==="fuel"){const d=n(a,"distance"),m=n(b,"mileage"),p=n(c,"fuel price");if(d<0||m<=0||p<0)throw new Error("Distance and price must be non-negative and mileage positive.");lines=["Fuel required: "+fmt(d/m)+" litres","Estimated trip cost: "+fmt(d/m*p)];}
      if(mode==="agedays"){const d=(Date.parse(b.value+"T00:00:00Z")-Date.parse(a.value+"T00:00:00Z"))/86400000;if(!Number.isFinite(d)||d<0)throw new Error("Choose valid dates in chronological order.");lines=["Elapsed age: "+d+" days","Approximate weeks: "+fmt(d/7)];}
      if(mode==="dateadd"){const d=new Date(a.value+"T00:00:00Z");if(Number.isNaN(d.getTime()))throw new Error("Choose a valid date.");d.setUTCDate(d.getUTCDate()+n(b,"number of days"));lines=["Result date: "+d.toISOString().slice(0,10)];}
      if(mode==="datasize"){const u={B:1,KB:1e3,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824,TiB:1099511627776},bytes=n(a,"size")*u[b.value];if(bytes<0)throw new Error("Size cannot be negative.");lines=["Converted value: "+fmt(bytes/u[c.value])+" "+c.value,"Bytes: "+fmt(bytes)];}
      if(mode==="temperature"){let v=n(a,"temperature"),cel=b.value==="Fahrenheit"?(v-32)*5/9:b.value==="Kelvin"?v-273.15:v;if(cel< -273.15)throw new Error("Temperature cannot be below absolute zero.");lines=["Celsius: "+fmt(cel)+" °C","Fahrenheit: "+fmt(cel*9/5+32)+" °F","Kelvin: "+fmt(cel+273.15)+" K"];}
      if(mode==="speed"){const v=n(a,"speed");if(v<0)throw new Error("Speed cannot be negative.");const ms=v*({"km/h":1/3.6,"mph":.44704,"m/s":1}[b.value]);lines=["km/h: "+fmt(ms*3.6),"mph: "+fmt(ms/.44704),"m/s: "+fmt(ms)];}
      if(mode==="volume"){const v=n(a,"volume");if(v<0)throw new Error("Volume cannot be negative.");const ml=v*({"litres":1000,"millilitres":1,"US gallons":3785.411784,"US cups":236.5882365}[b.value]);lines=["Litres: "+fmt(ml/1000),"Millilitres: "+fmt(ml),"US gallons: "+fmt(ml/3785.411784),"US cups: "+fmt(ml/236.5882365)];}
      if(mode==="length"){const v=n(a,"length");if(v<0)throw new Error("Length cannot be negative.");const m=v*({"metres":1,"kilometres":1000,"centimetres":.01,"inches":.0254,"feet":.3048,"miles":1609.344}[b.value]);lines=["Metres: "+fmt(m),"Kilometres: "+fmt(m/1000),"Centimetres: "+fmt(m*100),"Inches: "+fmt(m/.0254),"Feet: "+fmt(m/.3048),"Miles: "+fmt(m/1609.344)];}
      if(mode==="weight"){const v=n(a,"mass");if(v<0)throw new Error("Mass cannot be negative.");const kg=v*({"kilograms":1,"grams":.001,"pounds":.45359237,"ounces":.028349523125}[b.value]);lines=["Kilograms: "+fmt(kg),"Grams: "+fmt(kg*1000),"Pounds: "+fmt(kg/.45359237),"Ounces: "+fmt(kg/.028349523125)];}
      result=lines.join("\n");output.textContent=result;report("Calculation complete. Check important results independently.");
    }catch(e){result="";output.textContent="";report(e.message);}});
    copy.addEventListener("click",async()=>{if(!result)return report("Calculate a result first.");try{await navigator.clipboard.writeText(result);report("Copied result.");}catch{report("Select output and copy manually.");}});
  }

  async function loadSharedCore() {
    if (window.ZeroUploadCore) {
      core = window.ZeroUploadCore;
      return core;
    }
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/tool-core.js";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("The shared tool library could not be loaded. Check your connection and retry."));
      document.head.append(script);
    });
    core = window.ZeroUploadCore;
    if (!core) throw new Error("The shared tool library loaded without its functions. Please reload the page.");
    return core;
  }

  async function initialize() {
    if (!root) return;

    try {
      await loadSharedCore();
      const response = await fetch("/tools.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Tool settings could not be loaded.");
      const tools = await response.json();
      const tool = tools.find(item => item.slug === document.body.dataset.slug);
      if (!tool) return report("This tool is not configured. Return to the directory to choose another tool.");

      if (["image", "heic", "ico", "compress", "passport"].includes(tool.kind)) await imageTool(tool);
      else if (tool.kind === "imageedit") imageEditTool(tool);
      else if (tool.kind === "imagebase64") imageBase64Tool();
      else if (tool.kind === "textutil") textUtilityTool(tool);
      else if (tool.kind === "mathutil") mathUtilityTool(tool);
      else if (tool.kind === "unit") unitTool(tool);
      else if (tool.kind === "jsoncsv") jsonCsvTool(tool);
      else if (tool.kind === "text") textTool(tool);
      else if (tool.kind === "timezone") timezoneTool();
      else if (tool.kind === "timestamp") timestampTool();
      else report("This page does not have a converter assigned.");
    } catch (error) {
      report(error.message || "The tool could not start. Refresh the page and try again.");
    }
  }

  initialize();
})();