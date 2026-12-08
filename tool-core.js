(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ZeroUploadCore = api;
}(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function number(value, label) {
    if (value === null || value === undefined || String(value).trim() === "") throw new Error("Enter " + label + ".");
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) throw new Error("Enter a valid " + label + ".");
    return parsed;
  }

  function parseCsv(input) {
    if (typeof input !== "string") throw new TypeError("CSV input must be text.");
    const source = input.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    let closedQuote = false;

    function endField() { row.push(field); field = ""; closedQuote = false; }
    function endRow() {
      endField();
      if (row.some(cell => cell !== "")) rows.push(row);
      row = [];
    }

    for (let index = 0; index < source.length; index += 1) {
      const character = source[index];
      if (quoted) {
        if (character === '"') {
          if (source[index + 1] === '"') { field += '"'; index += 1; }
          else { quoted = false; closedQuote = true; }
        } else field += character;
        continue;
      }
      if (closedQuote) {
        if (character === " " || character === "\t") continue;
        if (character === ",") { endField(); continue; }
        if (character === "\r" || character === "\n") {
          endRow();
          if (character === "\r" && source[index + 1] === "\n") index += 1;
          continue;
        }
        throw new Error("Unexpected text after a quoted CSV field.");
      }
      if (character === ",") endField();
      else if (character === "\r" || character === "\n") {
        endRow();
        if (character === "\r" && source[index + 1] === "\n") index += 1;
      } else if (character === '"') {
        if (field !== "") throw new Error("A quote must begin at the start of a CSV field.");
        quoted = true;
      } else field += character;
    }
    if (quoted) throw new Error("CSV contains an unclosed quoted field.");
    if (field !== "" || row.length > 0 || closedQuote) {
      endField();
      if (row.some(cell => cell !== "")) rows.push(row);
    }
    return rows;
  }

  function csvCell(value) {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function flattenObject(value, prefix, output) {
    const target = output || Object.create(null);
    Object.keys(value).forEach(key => {
      const item = value[key];
      const name = prefix ? prefix + "." + key : key;
      if (item && typeof item === "object" && !Array.isArray(item)) flattenObject(item, name, target);
      else target[name] = Array.isArray(item) ? JSON.stringify(item) : item == null ? "" : String(item);
    });
    return target;
  }

  function jsonToCsv(input) {
    const records = typeof input === "string" ? JSON.parse(input) : input;
    if (!Array.isArray(records) || records.length === 0) throw new Error("Enter a JSON array containing at least one object.");
    if (records.some(item => !item || typeof item !== "object" || Array.isArray(item))) {
      throw new Error("Every item in the JSON array must be an object.");
    }
    const flattened = records.map(item => flattenObject(item));
    const headers = [];
    flattened.forEach(item => Object.keys(item).forEach(key => { if (!headers.includes(key)) headers.push(key); }));
    if (!headers.length) throw new Error("The JSON objects do not contain any fields.");
    return [
      headers.map(csvCell).join(","),
      ...flattened.map(item => headers.map(key => csvCell(item[key])).join(","))
    ].join("\r\n");
  }

  function csvToJson(input) {
    const rows = parseCsv(input);
    if (rows.length < 2) throw new Error("Add a header row and at least one data row.");
    const headers = rows[0].map(item => item.trim());
    if (headers.some(item => !item)) throw new Error("Every CSV column needs a heading in the first row.");
    if (new Set(headers).size !== headers.length) throw new Error("CSV column headings must be unique.");
    const records = rows.slice(1).map((row, index) => {
      if (row.length > headers.length) throw new Error("Row " + (index + 2) + " has more values than the header row.");
      return Object.fromEntries(headers.map((heading, column) => [heading, row[column] === undefined ? "" : row[column]]));
    });
    return JSON.stringify(records, null, 2);
  }

  function encodeBase64Utf8(value) {
    const bytes = new TextEncoder().encode(String(value));
    if (root && typeof root.btoa === "function") {
      let binary = "";
      for (let index = 0; index < bytes.length; index += 0x8000) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, index + 0x8000));
      }
      return root.btoa(binary);
    }
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    throw new Error("Base64 encoding is not available in this browser.");
  }

  function decodeBase64Utf8(value) {
    const clean = String(value).trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    if (!clean || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) throw new Error("Enter valid Base64 text.");
    const unpadded = clean.replace(/=+$/, "");
    const padded = unpadded + "=".repeat((4 - unpadded.length % 4) % 4);
    let bytes;
    if (root && typeof root.atob === "function") {
      const binary = root.atob(padded);
      bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    } else if (typeof Buffer !== "undefined") bytes = new Uint8Array(Buffer.from(padded, "base64"));
    else throw new Error("Base64 decoding is not available in this browser.");
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (error) {
      throw new Error("The decoded Base64 data is not valid UTF-8 text.");
    }
  }

  function normalizeColor(input) {
    const source = String(input).trim();
    let red, green, blue;
    const hex = source.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    const rgb = source.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
    const hsl = source.match(/^hsl\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i);
    if (hex) {
      let value = hex[1];
      if (value.length === 3) value = value.split("").map(part => part + part).join("");
      red = parseInt(value.slice(0, 2), 16);
      green = parseInt(value.slice(2, 4), 16);
      blue = parseInt(value.slice(4, 6), 16);
    } else if (rgb) {
      [red, green, blue] = rgb.slice(1).map(Number);
      if ([red, green, blue].some(value => value < 0 || value > 255)) throw new Error("RGB channel values must be between 0 and 255.");
    } else if (hsl) {
      let [hue, saturation, lightness] = hsl.slice(1).map(Number);
      if (saturation < 0 || saturation > 100 || lightness < 0 || lightness > 100) throw new Error("HSL saturation and lightness must be between 0% and 100%.");
      hue = ((hue % 360) + 360) % 360;
      saturation /= 100;
      lightness /= 100;
      const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
      const segment = hue / 60;
      const secondary = chroma * (1 - Math.abs(segment % 2 - 1));
      let channels;
      if (segment < 1) channels = [chroma, secondary, 0];
      else if (segment < 2) channels = [secondary, chroma, 0];
      else if (segment < 3) channels = [0, chroma, secondary];
      else if (segment < 4) channels = [0, secondary, chroma];
      else if (segment < 5) channels = [secondary, 0, chroma];
      else channels = [chroma, 0, secondary];
      const match = lightness - chroma / 2;
      [red, green, blue] = channels.map(value => Math.round((value + match) * 255));
    } else {
      throw new Error("Enter HEX (#315ce8), RGB (rgb(49, 92, 232)) or HSL (hsl(228, 80%, 55%)).");
    }

    const hexPart = value => value.toString(16).padStart(2, "0");
    const r = red / 255, g = green / 255, b = blue / 255;
    const maximum = Math.max(r, g, b), minimum = Math.min(r, g, b), delta = maximum - minimum;
    const lightness = (maximum + minimum) / 2;
    let hue = 0, saturation = 0;
    if (delta !== 0) {
      saturation = delta / (1 - Math.abs(2 * lightness - 1));
      if (maximum === r) hue = ((g - b) / delta) % 6;
      else if (maximum === g) hue = (b - r) / delta + 2;
      else hue = (r - g) / delta + 4;
      hue *= 60;
      if (hue < 0) hue += 360;
    }
    return {
      hex: "#" + hexPart(red) + hexPart(green) + hexPart(blue),
      rgb: "rgb(" + red + ", " + green + ", " + blue + ")",
      hsl: "hsl(" + Math.round(hue) + ", " + Math.round(saturation * 100) + "%, " + Math.round(lightness * 100) + "%)"
    };
  }

  function randomInteger(maximum, cryptoSource) {
    const cryptoApi = cryptoSource || (root && root.crypto);
    if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") throw new Error("Secure random generation is not available in this browser.");
    const range = 0x100000000;
    const limit = Math.floor(range / maximum) * maximum;
    const buffer = new Uint32Array(1);
    let value;
    do { cryptoApi.getRandomValues(buffer); value = buffer[0]; } while (value >= limit);
    return value % maximum;
  }

  function generatePassword(length, cryptoSource) {
    const size = Number(length);
    if (!Number.isInteger(size) || size < 8 || size > 128) throw new Error("Choose a password length from 8 to 128 characters.");
    const groups = [
      "ABCDEFGHJKLMNPQRSTUVWXYZ",
      "abcdefghijkmnopqrstuvwxyz",
      "23456789",
      "!#$%&()*+,-./:;=?@[]^_{|}~"
    ];
    const all = groups.join("");
    const output = groups.map(group => group[randomInteger(group.length, cryptoSource)]);
    while (output.length < size) output.push(all[randomInteger(all.length, cryptoSource)]);
    for (let index = output.length - 1; index > 0; index -= 1) {
      const other = randomInteger(index + 1, cryptoSource);
      [output[index], output[other]] = [output[other], output[index]];
    }
    return output.join("");
  }

  function uuidV4(cryptoSource) {
    const cryptoApi = cryptoSource || (root && root.crypto);
    if (!cryptoApi) throw new Error("Secure random generation is not available in this browser.");
    if (typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
    if (typeof cryptoApi.getRandomValues !== "function") throw new Error("Secure random generation is not available in this browser.");
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, value => value.toString(16).padStart(2, "0"));
    return [hex.slice(0, 4).join(""), hex.slice(4, 6).join(""), hex.slice(6, 8).join(""), hex.slice(8, 10).join(""), hex.slice(10).join("")].join("-");
  }

  function dateParts(value, label) {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) throw new Error("Choose a valid " + label + ".");
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const timestamp = Date.UTC(year, month - 1, day);
    const date = new Date(timestamp);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new Error("Choose a real calendar date for " + label + ".");
    return { year, month, day, timestamp };
  }

  function calculate(action, values) {
    const n = (key, label) => number(values[key], label);
    const money = value => value.toFixed(2);
    if (action === "percent") {
      const percentage = n("a", "a percentage"), base = n("b", "a number");
      return [{ label: "Result", value: money(percentage * base / 100) }];
    }
    if (action === "discount") {
      const price = n("a", "an original price"), rate = n("b", "a discount percentage");
      if (price < 0 || rate < 0 || rate > 100) throw new Error("Use a non-negative price and a discount from 0% to 100%.");
      const saving = price * rate / 100;
      return [{ label: "You save", value: money(saving) }, { label: "Price after discount", value: money(price - saving) }];
    }
    if (action === "gst") {
      const amount = n("a", "an amount"), rate = n("b", "a GST rate");
      if (amount < 0 || rate < 0) throw new Error("Amount and GST rate cannot be negative.");
      const tax = amount * rate / 100;
      return [{ label: "GST amount", value: money(tax) }, { label: "Total including GST", value: money(amount + tax) }];
    }
    if (action === "emi") {
      const principal = n("a", "a loan amount"), annualRate = n("b", "an annual interest rate"), months = n("c", "a tenure in months");
      if (principal <= 0 || annualRate < 0 || !Number.isInteger(months) || months < 1 || months > 1200) throw new Error("Enter a loan above zero, a non-negative rate and a whole-number tenure from 1 to 1,200 months.");
      const monthlyRate = annualRate / 1200;
      const payment = monthlyRate === 0 ? principal / months : principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1);
      return [{ label: "Estimated monthly EMI", value: money(payment) }, { label: "Total payments", value: money(payment * months) }, { label: "Total interest", value: money(payment * months - principal) }];
    }
    if (action === "simple" || action === "compound") {
      const principal = n("a", "a principal amount"), rate = n("b", "an annual interest rate") / 100, years = n("c", "a duration in years");
      if (principal <= 0 || rate < 0 || years < 0) throw new Error("Use a principal above zero, a non-negative rate and non-negative time.");
      let finalAmount;
      if (action === "simple") finalAmount = principal * (1 + rate * years);
      else {
        const periods = n("d", "compounding periods per year");
        if (!Number.isInteger(periods) || periods < 1 || periods > 365) throw new Error("Compounding periods must be a whole number from 1 to 365.");
        finalAmount = principal * Math.pow(1 + rate / periods, periods * years);
      }
      return [{ label: "Estimated final amount", value: money(finalAmount) }, { label: "Estimated interest earned", value: money(finalAmount - principal) }];
    }
    if (action === "age" || action === "date") {
      const start = dateParts(values.a, action === "age" ? "birth date" : "start date");
      const end = dateParts(values.b, "end date");
      if (end.timestamp < start.timestamp) throw new Error("The end date must be on or after the start date.");
      const days = (end.timestamp - start.timestamp) / 86400000;
      if (action === "date") return [{ label: "Difference", value: days + (days === 1 ? " day" : " days") }, { label: "Approximate weeks", value: (days / 7).toFixed(2) + " weeks" }];
      // Calculate completed calendar years and months using clamped anniversaries.
      // This handles month ends and leap-day birthdays consistently (Feb 29 -> Feb 28
      // in non-leap years), without relying on the visitor's local timezone.
      const monthLength = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
      const addMonthsClamped = (date, count) => {
        const absoluteMonth = date.year * 12 + (date.month - 1) + count;
        const year = Math.floor(absoluteMonth / 12);
        const month = absoluteMonth - year * 12 + 1;
        const day = Math.min(date.day, monthLength(year, month));
        return { year, month, day, timestamp: Date.UTC(year, month - 1, day) };
      };
      let years = end.year - start.year;
      if (addMonthsClamped(start, years * 12).timestamp > end.timestamp) years -= 1;
      let cursor = addMonthsClamped(start, years * 12);
      let months = (end.year - cursor.year) * 12 + end.month - cursor.month;
      if (addMonthsClamped(cursor, months).timestamp > end.timestamp) months -= 1;
      cursor = addMonthsClamped(cursor, months);
      const remainingDays = Math.round((end.timestamp - cursor.timestamp) / 86400000);
      const plural = (count, unit) => count + " " + unit + (count === 1 ? "" : "s");
      const thisYearBirthday = addMonthsClamped(start, years * 12);
      const nextBirthdayDate = thisYearBirthday.timestamp > end.timestamp
        ? thisYearBirthday
        : addMonthsClamped(start, (years + 1) * 12);
      const nextBirthday = plural(
        Math.max(0, Math.round((nextBirthdayDate.timestamp - end.timestamp) / 86400000)),
        "day"
      );
      return [
        { label: "Age", value: [plural(years, "year"), plural(months, "month"), plural(remainingDays, "day")].join(", ") },
        { label: "Total months", value: plural(years * 12 + months, "month") },
        { label: "Total days", value: plural(days, "day") },
        { label: "Next birthday", value: nextBirthday }
      ];
    }
    if (action === "bmi") {
      const weight = n("a", "a weight"), height = n("b", "a height") / 100;
      if (weight <= 0 || height <= 0) throw new Error("Enter a weight and height above zero.");
      const bmi = weight / (height * height);
      const category = bmi < 18.5 ? "Below the adult reference range" : bmi < 25 ? "Within the adult reference range" : bmi < 30 ? "Above the adult reference range" : "In the high adult reference range";
      return [{ label: "BMI", value: bmi.toFixed(1) }, { label: "Adult reference category", value: category }];
    }
    if (action === "cagr") {
      const beginning = n("a", "a beginning value"), ending = n("b", "an ending value"), years = n("c", "a number of years");
      if (beginning <= 0 || ending < 0 || years <= 0) throw new Error("Beginning value and years must be above zero; ending value cannot be negative.");
      return [{ label: "Compound annual growth rate", value: ((Math.pow(ending / beginning, 1 / years) - 1) * 100).toFixed(2) + "% per year" }];
    }
    if (action === "margin") {
      const revenue = n("a", "revenue or selling price"), cost = n("b", "a cost");
      if (revenue <= 0 || cost < 0) throw new Error("Revenue must be above zero and cost cannot be negative.");
      const profit = revenue - cost;
      return [{ label: "Profit", value: money(profit) }, { label: "Profit margin", value: (profit / revenue * 100).toFixed(2) + "%" }];
    }
    if (action === "tip") {
      const bill = n("a", "a bill amount"), rate = n("b", "a tip percentage"), people = n("c", "a number of people");
      if (bill < 0 || rate < 0 || !Number.isInteger(people) || people < 1 || people > 1000) throw new Error("Use a non-negative bill and tip, and a whole number of people from 1 to 1,000.");
      const total = bill * (1 + rate / 100);
      return [{ label: "Total including tip", value: money(total) }, { label: "Each person pays", value: money(total / people) }];
    }
    throw new Error("Choose a supported calculator.");
  }

  return { calculate, csvCell, csvToJson, decodeBase64Utf8, encodeBase64Utf8, flattenObject, generatePassword, jsonToCsv, normalizeColor, parseCsv, uuidV4 };
}));