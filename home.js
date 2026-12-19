"use strict";
(() => {
  const navToggle = document.getElementById("mobileNavToggle");
  const primaryNavigation = document.getElementById("primaryNavigation");
  if (navToggle && primaryNavigation) {
    const closeNavigation = () => {
      navToggle.setAttribute("aria-expanded", "false");
      primaryNavigation.classList.remove("is-open");
    };
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") !== "true";
      navToggle.setAttribute("aria-expanded", String(open));
      primaryNavigation.classList.toggle("is-open", open);
    });
    primaryNavigation.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", closeNavigation);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeNavigation();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) closeNavigation();
    });
  }

  const search = document.getElementById("tool-search");
  const form = document.getElementById("tool-search-form");
  const clear = document.getElementById("clear-search");
  const reset = document.getElementById("reset-search");
  const result = document.getElementById("directory-result");
  const empty = document.getElementById("no-results");
  const directory = document.getElementById("tools");
  const year = document.getElementById("year");
  const cards = Array.from(document.querySelectorAll("[data-tool-card]"));

  // Add consistent inline SVG illustrations to the category shortcuts.
  const hubCategoryIcons = {
    "developer-tools": { bg:"#f0edff", color:"#7055d9", path:'<path d="m9 8-4 4 4 4m6-8 4 4-4 4M14 5l-4 14"/>' },
    "calculators": { bg:"#e8f8f1", color:"#159879", path:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 7h6M9 12h.01M15 12h.01M9 16h.01M15 16h.01"/>' },
    "image-converters": { bg:"#fff0e7", color:"#cf7842", path:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 3 3 3-4 5 6"/>' },
    "image-compression": { bg:"#fff0e7", color:"#cf7842", path:'<path d="M12 3v18M3 12h18M5.5 5.5l13 13m0-13-13 13"/><circle cx="12" cy="12" r="8"/>' },
    "image-resizing": { bg:"#fff0e7", color:"#cf7842", path:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8z"/>' },
    "image-editing": { bg:"#fff0e7", color:"#cf7842", path:'<path d="m4 20 4.5-1 10-10a2.8 2.8 0 0 0-4-4l-10 10L4 20Z"/><path d="m13 7 4 4"/>' },
    "unit-converters": { bg:"#f2f5e9", color:"#81963a", path:'<path d="M4 7h16M4 17h16M8 4 4 7l4 3m8 4 4 3-4 3"/>' },
    "data-converters": { bg:"#eaf5ff", color:"#3483c4", path:'<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="8" cy="6" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/><circle cx="10" cy="18" r="1.5" fill="currentColor"/>' },
    "text-utilities": { bg:"#fff0f6", color:"#c45d8c", path:'<path d="M5 6h14M5 12h10M5 18h7"/><path d="M18 15v6m-3-3h6"/>' },
    "time-converters": { bg:"#e9f8fa", color:"#168b99", path:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' }
  };
  document.querySelectorAll(".category-hub-links .card").forEach(card => {
    if (card.querySelector(".hub-icon")) return;
    const slug = (card.getAttribute("href") || "").split("/").filter(Boolean)[0] || "";
    const icon = hubCategoryIcons[slug];
    if (!icon) return;
    const holder = document.createElement("span");
    holder.className = "hub-icon";
    holder.style.setProperty("--hub-bg", icon.bg);
    holder.style.setProperty("--hub-color", icon.color);
    holder.setAttribute("aria-hidden", "true");
    holder.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icon.path + '</svg>';
    card.prepend(holder);
  });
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

  const total = cards.length;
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