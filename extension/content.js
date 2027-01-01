(() => {
  // The "Premium Brands" filter group, as it appears in the `rh` URL parameter. The value
  // after the ":" differs per site (amazon.de: p_n_g-101015887018111:207300310031), so it is
  // taken from Amazon's own sidebar link.
  const GROUP = "p_n_g-101015887018111";
  // Per tab: the search the user turned the filter off for, and the search just redirected.
  const OFF_KEY = "premium-brands-off";
  const REDIRECT_KEY = "premium-brands-redirected";

  const filters = (url) => (url.searchParams.get("rh") ?? "").split(",").filter(Boolean);
  const isPremium = (filter) => filter.startsWith(`${GROUP}:`);
  const premiumFilter = (url) => filters(url).find(isPremium);
  const hasFilter = (url) => Boolean(premiumFilter(url));
  const searchTerm = (url) => url.searchParams.get("k")?.trim().toLowerCase();

  // The manifest patterns are broader than search pages: Chrome matches them against the
  // query string too, Safari doesn't, so they can't contain a "?".
  const isSearchPage = (url) => url.origin === location.origin && /^(\/-\/[^/]+)?\/s\/?$/.test(url.pathname);

  const page = new URL(location.href);
  if (!isSearchPage(page)) return;

  let label;

  const showAllResults = () => {
    const url = new URL(location.href);
    if (searchTerm(url)) sessionStorage.setItem(OFF_KEY, searchTerm(url));
    const rest = filters(url).filter((filter) => !isPremium(filter));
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
    if (on && !label) createLabel();
    if (label) label.style.display = on ? "block" : "none";
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateLabel, { once: true });
  else updateLabel();
  // Keeps the label right if Amazon changes the filters without loading a new page.
  globalThis.navigation?.addEventListener("currententrychange", () => document.body && updateLabel());

  const search = searchTerm(page);
  if (!search) return;

  // The filter is on (again), so any earlier "off" no longer applies.
  if (hasFilter(page)) {
    sessionStorage.removeItem(OFF_KEY);
    sessionStorage.removeItem(REDIRECT_KEY);
    return;
  }

  // Coming straight from the filtered results of the same search: the user unticked it.
  const previous = URL.canParse(document.referrer) ? new URL(document.referrer) : null;
  if (previous && isSearchPage(previous) && hasFilter(previous) && searchTerm(previous) === search) {
    sessionStorage.setItem(OFF_KEY, search);
  }
  if (sessionStorage.getItem(OFF_KEY) === search) return;

  // Redirected already, but Amazon served the page without the filter: don't loop.
  if (sessionStorage.getItem(REDIRECT_KEY) === search) {
    sessionStorage.removeItem(REDIRECT_KEY);
    return;
  }

  // Only follow Amazon's own sidebar link: forcing the filter where it isn't offered
  // (books, for example) hides nearly all results.
  // If the group ever offers more than one value, it may no longer mean Premium Brands only,
  // so do nothing rather than guess.
  const applyFilter = () => {
    const links = /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll(`a[href*="${GROUP}"]`));
    const targets = [...links]
      .map((link) => new URL(link.href))
      .filter((target) => target.origin === location.origin && hasFilter(target));
    const values = new Set(targets.map(premiumFilter));
    if (!values.size) return;
    observer.disconnect();
    if (values.size > 1) return;
    sessionStorage.setItem(REDIRECT_KEY, search);
    location.replace(targets[0].href);
  };

  const observer = new MutationObserver(applyFilter);
  observer.observe(document, { childList: true, subtree: true });
  window.addEventListener("load", () => observer.disconnect(), { once: true });
})();
