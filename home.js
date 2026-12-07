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

  if (year) year.textContent = new Date().getFullYear();
  const total = cards.length;
  const count = document.getElementById("tool-count");
  if (count) count.textContent = String(total);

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
