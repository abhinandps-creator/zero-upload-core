"use strict";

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

  const buttonIcons = [
    [/convert|resize|compress/i, "⇄"],
    [/calculate/i, "∑"],
    [/download/i, "↓"],
    [/copy/i, "▣"],
    [/clear|reset/i, "↺"],
    [/generate|create|run|test|decode|encode|format|compare|hash|check/i, "✦"]
  ];

  const makeButton = (label, secondary) => {
    const button = node("button", secondary ? "btn secondary" : "btn", "");
    button.type = "button";
    const icon = node("span", "btn__icon", (buttonIcons.find(([pattern]) => pattern.test(label)) || [null, "•"])[1]);
    icon.setAttribute("aria-hidden", "true");
    button.append(icon, node("span", "", label));
    return button;
  };

  const makeField = (labelText, id, type, value, hint) => {
    const wrapper = node("div", "field");
    const label = node("label", "", labelText);
    label.htmlFor = id;
    const input = document.createElement(type === "textarea" ? "textarea" : "input");
    input.id = id;
    if (type !== "textarea") input.type = type || "text";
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