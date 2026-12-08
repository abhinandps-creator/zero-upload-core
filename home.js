"use strict";
(() => {
  const search = document.getElementById("tool-search");
  const form = document.getElementById("tool-search-form");
  const clear = document.getElementById("clear-search");
  const reset = document.getElementById("reset-search");
  const result = document.getElementById("directory-result");
  const empty = document.getElementById("no-results");
  const directory = document.getElementById("tools");
  const year = document.getElementById("year");
  const cards = Array.from(document.querySelectorAll("[data-tool-card]"));
  const groups = Array.from(document.querySelectorAll("[data-tool-group]"));
  const filters = Array.from(document.querySelectorAll("[data-category-filter]"));
  let activeCategory = "all";

  // Give every directory card a task-specific visual cue rather than
  // repeating the same generic code or category symbol.
  const taskIcons = {
    json: "{}", base64: "🔐", url: "🔗", jwt: "🪪", uuid: "🆔", hash: "🔏",
    password: "🔑", regex: "🔎", color: "🎨", html: "🏷️", timestamp: "⏱️",
    lorem: "✍️", slug: "🔗", diff: "📝", csv: "📊",
    percent: "%", discount: "🏷️", gst: "🧾", emi: "🏦", simple: "📈",
    compound: "📈", age: "🎂", date: "📅", bmi: "⚖️", cagr: "📊",
    margin: "💹", tip: "🧮",
    "png-to-webp": "🖼️", "png-to-jpg": "🌄", "jpg-to-png": "🌅",
    "jpg-to-webp": "🖼️", "webp-to-png": "🌄", "webp-to-jpg": "🌅",
    "png-to-ico": "🪟", "heic-to-jpg": "📷",
    "compress-jpg-to-50kb": "🗜️", "compress-image-to-100kb": "📦",
    "resize-image-for-passport": "🪪",
    "json-to-csv": "📊", "csv-to-json": "📋",
    "text-to-base64": "🔐", "url-encoder-decoder": "🔗",
    "ist-to-est": "🌐", "unix-timestamp-converter": "🕒",
    "cm-to-inches": "📏", "inches-to-cm": "📐",
    "kg-to-lbs": "⚖️", "lbs-to-kg": "⚖️",
    "sq-ft-to-cents": "🏡", "sq-m-to-sq-ft": "📐"
  };
  const categoryIcons = {
    "Developer tools": "⌘", "Calculators": "∑", "Image conversion": "🖼️",
    "Image compression": "🗜️", "Image resizing": "📐", "Data conversion": "📊",
    "Text utilities": "🔤", "Time conversion": "🕒", "Unit conversion": "↔", "Image editing": "✂️"
  };
  cards.forEach(card => {
    const icon = card.querySelector(".tool-card__icon");
    if (!icon || icon.querySelector("svg")) return;
    const href = card.getAttribute("href") || "";
    const queryAction = href.match(/[?&]tool=([^&]+)/)?.[1];
    const path = href.split("?")[0].replace(/^\/+|\/+$/g, "");
    const key = queryAction || path;
    icon.textContent = taskIcons[key] || categoryIcons[card.dataset.category] || "✦";
    icon.dataset.iconCategory = (card.dataset.category || "tools").toLowerCase().replace(/[^a-z]+/g, "-");
    icon.setAttribute("aria-label", (card.querySelector("strong")?.textContent || "Tool") + " icon");
  });

  if (year) year.textContent = new Date().getFullYear();
  const total = cards.length;
  const count = document.getElementById("tool-count");
  if (count) count.textContent = String(total);
  const categoryTotals = new Map();
  cards.forEach(card => categoryTotals.set(card.dataset.category, (categoryTotals.get(card.dataset.category) || 0) + 1));
  const categoryCount = document.getElementById("category-count");
  if (categoryCount) categoryCount.textContent = String(categoryTotals.size);
  filters.forEach(button => {
    const badge = button.querySelector("span");
    if (badge) badge.textContent = String(button.dataset.categoryFilter === "all" ? total : (categoryTotals.get(button.dataset.categoryFilter) || 0));
  });

  function render() {
    const query = (search?.value || "").trim().toLocaleLowerCase();
    let visible = 0;

    cards.forEach(card => {
      const matchesText = !query || (card.dataset.search || card.textContent).toLocaleLowerCase().includes(query);
      const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
      const show = matchesText && matchesCategory;
      card.hidden = !show;
      if (show) visible += 1;
    });

    groups.forEach(group => {
      group.hidden = !group.querySelector("[data-tool-card]:not([hidden])");
    });

    if (result) result.textContent = visible === total
      ? `Showing all ${total} tools and toolkits`
      : `Showing ${visible} of ${total} tools and toolkits`;
    if (empty) empty.classList.toggle("hidden", visible !== 0);
    if (clear) clear.hidden = !query;
    filters.forEach(button => {
      const selected = button.dataset.categoryFilter === activeCategory;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  search?.addEventListener("input", render);
  form?.addEventListener("submit", event => {
    event.preventDefault();
    directory?.scrollIntoView({ behavior: "smooth", block: "start" });
    search?.focus({ preventScroll: true });
  });
  clear?.addEventListener("click", () => {
    if (search) search.value = "";
    render();
    search?.focus();
  });
  reset?.addEventListener("click", () => {
    activeCategory = "all";
    if (search) search.value = "";
    render();
    search?.focus();
  });
  filters.forEach(button => button.addEventListener("click", () => {
    activeCategory = button.dataset.categoryFilter || "all";
    render();
  }));

  render();
})();
