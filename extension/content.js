(() => {
  // The "Premium Brands" filter on amazon.de, as it appears in the `rh` URL parameter.
  const FILTER = "p_n_g-101015887018111:207300310031";
  const VALUE_ID = FILTER.split(":")[1];
  const STORAGE_KEY = "premium-brands-last-search";

  const filters = (url) => (url.searchParams.get("rh") ?? "").split(",").filter(Boolean);
  const hasFilter = (url) => filters(url).includes(FILTER);
  const searchTerm = (url) => url.searchParams.get("k")?.trim().toLowerCase();

  const page = new URL(location.href);
  // The manifest patterns are broader than search pages: Chrome matches them against the
  // query string too, Safari doesn't, so they can't contain a "?".
  if (!/^(\/-\/[^/]+)?\/s\/?$/.test(page.pathname)) return;

  let label;

  const showAllResults = () => {
    const url = new URL(location.href);
    const rest = filters(url).filter((filter) => filter !== FILTER);
    if (rest.length) url.searchParams.set("rh", rest.join(","));
    else url.searchParams.delete("rh");
    // The page number and Amazon's tracking values belong to the filtered results.
    for (const name of ["page", "rnid", "ds", "qid", "ref", "dc"]) url.searchParams.delete(name);
    location.assign(url.href);
  };

  // Styles are set from script, in a shadow root, so Amazon's CSS and CSP can't affect them.
  const createLabel = () => {
    label = document.createElement("div");
    label.style.cssText = "all: initial; position: fixed; left: 16px; bottom: 16px; z-index: 2147483647;";
    const box = document.createElement("div");
    box.style.cssText =
      "display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 16px; border-radius: 999px;" +
      "background: #4338ca; color: #fff; font: 14px/1.4 system-ui, sans-serif; box-shadow: 0 2px 10px rgb(0 0 0 / 0.3);";
    const text = document.createElement("span");
    text.textContent = "Premium Brands filter is on";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Show all results";
    button.style.cssText =
      "padding: 6px 12px; border: 0; border-radius: 999px; background: #fff; color: #312e81; font: inherit; font-weight: 600; cursor: pointer;";
    button.addEventListener("click", showAllResults);
    box.append(text, button);
    label.attachShadow({ mode: "open" }).append(box);
    document.body.append(label);
  };

  const updateLabel = () => {
    const url = new URL(location.href);
    const on = hasFilter(url);
    if (on && searchTerm(url)) sessionStorage.setItem(STORAGE_KEY, searchTerm(url));
    if (on && !label) createLabel();
    if (label) label.style.display = on ? "block" : "none";
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateLabel, { once: true });
  else updateLabel();
  // Keeps the label right if Amazon changes the filters without loading a new page.
  globalThis.navigation?.addEventListener("currententrychange", () => document.body && updateLabel());

  const search = searchTerm(page);
  if (!search) return;

  if (hasFilter(page)) {
    sessionStorage.setItem(STORAGE_KEY, search);
    return;
  }

  // Already filtered once in this tab, so the user turned it off. Also prevents redirect loops.
  if (sessionStorage.getItem(STORAGE_KEY) === search) return;

  // Only follow Amazon's own sidebar link: forcing the filter where it isn't offered
  // (books, for example) hides nearly all results.
  const applyFilter = () => {
    const links = /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll(`a[href*="${VALUE_ID}"]`));
    for (const link of links) {
      const target = new URL(link.href);
      if (target.origin !== location.origin || !hasFilter(target)) continue;
      observer.disconnect();
      sessionStorage.setItem(STORAGE_KEY, search);
      location.replace(target.href);
      return;
    }
  };

  const observer = new MutationObserver(applyFilter);
  observer.observe(document, { childList: true, subtree: true });
  window.addEventListener("load", () => observer.disconnect(), { once: true });
})();
