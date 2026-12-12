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

  const taskIcons = {
    json:"{}","base64":"B64",url:"URL",jwt:"JWT",uuid:"ID",hash:"SHA",password:"KEY",regex:"RE",
    color:"HEX",html:"HTML",timestamp:"TIME",lorem:"TXT",slug:"SLUG",diff:"DIFF",csv:"CSV",
    percent:"%",discount:"OFF",gst:"GST",emi:"EMI",simple:"INT",compound:"CAGR",age:"AGE",date:"DATE",
    bmi:"BMI",cagr:"CAGR",margin:"MARG",tip:"TIP",
    "png-to-webp":"WEBP","png-to-jpg":"JPG","jpg-to-png":"PNG","jpg-to-webp":"WEBP",
    "webp-to-png":"PNG","webp-to-jpg":"JPG","png-to-ico":"ICO","heic-to-jpg":"HEIC",
    "compress-jpg-to-50kb":"50KB","compress-image-to-100kb":"100KB","resize-image-for-passport":"ID",
    "json-to-csv":"CSV","csv-to-json":"JSON","text-to-base64":"B64","url-encoder-decoder":"URL",
    "ist-to-est":"TZ","unix-timestamp-converter":"TIME","cm-to-inches":"CM","inches-to-cm":"IN",
    "kg-to-lbs":"KG","lbs-to-kg":"LBS","sq-ft-to-cents":"AREA","sq-m-to-sq-ft":"M²"
  };
  const categoryIcons = {
    "Developer tools":"DEV","Calculators":"∑","Image conversion":"IMG","Image compression":"ZIP",
    "Image resizing":"SIZE","Data conversion":"DATA","Text utilities":"TXT","Time conversion":"TIME",
    "Unit conversion":"UNIT","Image editing":"EDIT"
  };

  cards.forEach(card => {
    const icon = card.querySelector(".tool-card__icon");
    if (!icon) return;
    const category = card.dataset.category || "Tools";
    const iconCategory = category.toLowerCase().replace(/[^a-z]+/g, "-");
    icon.dataset.iconCategory = iconCategory;
    if (icon.querySelector("svg")) return;
    const href = card.getAttribute("href") || "";
    const queryAction = href.match(/[?&]tool=([^&]+)/)?.[1];
    const path = href.split("?")[0].replace(/^\/+|\/+$/g, "");
    const key = queryAction || path;
    icon.textContent = taskIcons[key] || categoryIcons[category] || "✦";
    icon.setAttribute("aria-hidden", "true");
  });

  if (year) year.textContent = String(new Date().getFullYear());

  // The directory cards are the single source of truth for all visible counts.\n  const total = cards.length;
  const count = document.getElementById("tool-count");
  if (count) count.textContent = String(total);

  const categoryTotals = new Map();
  cards.forEach(card => {
    const category = card.dataset.category || "Other";
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + 1);
  });
  const categoryCount = document.getElementById("category-count");
  if (categoryCount) categoryCount.textContent = String(categoryTotals.size);

  filters.forEach(button => {
    const badge = button.querySelector("span");
    if (!badge) return;
    const category = button.dataset.categoryFilter;
    badge.textContent = String(category === "all" ? total : (categoryTotals.get(category) || 0));
  });

  function render() {
    const query = (search?.value || "").trim().toLocaleLowerCase();
    let visible = 0;

    cards.forEach(card => {
      const text = (card.dataset.search || card.textContent || "").toLocaleLowerCase();
      const matchesText = !query || text.includes(query);
      const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
      const show = matchesText && matchesCategory;
      card.hidden = !show;
      if (show) visible += 1;
    });

    groups.forEach(group => {
      group.hidden = !group.querySelector("[data-tool-card]:not([hidden])");
    });

    if (result) result.textContent = visible === total
      ? "Showing all " + total + " tools and toolkits"
      : "Showing " + visible + " of " + total + " tools and toolkits";
    if (empty) empty.hidden = visible !== 0;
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

  // A small URL API makes directory searches shareable without changing tool URLs.
  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get("category");
  if (initialCategory && (initialCategory === "all" || categoryTotals.has(initialCategory))) {
    activeCategory = initialCategory;
  }
  const initialQuery = params.get("q");
  if (initialQuery && search) search.value = initialQuery;

  render();
})();