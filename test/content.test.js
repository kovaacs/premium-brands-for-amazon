const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const code = fs.readFileSync(path.join(__dirname, "../extension/content.js"), "utf8");
const RH = "p_n_g-101015887018111%3A207300310031";
const BASE = "https://www.amazon.de";

const fakeElement = () => {
  const element = { style: {}, children: [], append: (...items) => element.children.push(...items) };
  element.attachShadow = () => element;
  element.addEventListener = (_type, fn) => { element.click = fn; };
  return element;
};
const flatten = (element) => [element, ...element.children.flatMap(flatten)];

// Loads one page in a tab and returns the URL it was redirected to, or null.
// `links` are the sidebar links that appear while the page loads; an array appears all at once.
// `from` is the page the user came from (the referrer).
function visit(url, options) {
  return load(url, options).redirect;
}

// Same, but also returns the on-page "Show all results" button and where clicking it goes.
function load(url, { links = [], tab = new Map(), from = "" } = {}) {
  const redirects = [];
  let onMutation;
  let observing = false;
  const found = [];
  const body = fakeElement();
  const assigned = [];
  let onReady;
  const { href, origin } = new URL(url, BASE);
  const window = { addEventListener: (_type, fn) => { window.onLoad = fn; } };
  vm.runInNewContext(code, {
    URL,
    window,
    location: { href, origin, replace: (to) => redirects.push(to), assign: (to) => assigned.push(to) },
    sessionStorage: {
      getItem: (k) => tab.get(k) ?? null,
      setItem: (k, v) => tab.set(k, v),
      removeItem: (k) => tab.delete(k),
    },
    document: {
      readyState: "loading",
      referrer: from && new URL(from, BASE).href,
      body,
      createElement: fakeElement,
      addEventListener: (_type, fn) => { onReady = fn; },
      querySelectorAll: (selector) => {
        const id = selector.match(/"(.+)"/)[1];
        return found.filter((link) => link.href.includes(id));
      },
    },
    MutationObserver: class {
      constructor(fn) { onMutation = fn; }
      observe() { observing = true; }
      disconnect() { observing = false; }
    },
  });
  for (const batch of links) {
    for (const link of [batch].flat()) found.push({ href: new URL(link, BASE).href });
    if (observing) onMutation();
  }
  onReady?.();
  window.onLoad?.();
  assert.equal(observing, false, "observer must not keep running");
  assert.ok(redirects.length <= 1, "at most one redirect per page");
  const button = flatten(body).find((element) => element.textContent === "Show all results");
  return { redirect: redirects[0] ?? null, button, assigned };
}

test("follows the sidebar link on a new search", () => {
  const link = `/s?k=headphones&rh=${RH}&ds=v1`;
  assert.equal(visit("/s?k=headphones", { links: ["/s?k=headphones&rh=p_72%3A1", link] }), BASE + link);
});

test("keeps the language path", () => {
  const link = `/-/en/s?k=headphones&rh=${RH}`;
  assert.equal(visit("/-/en/s?k=headphones", { links: [link] }), BASE + link);
});

test("keeps other active filters", () => {
  const link = `/s?k=tv&rh=n%3A123%2C${RH}`;
  assert.equal(visit("/s?k=tv&rh=n%3A123", { links: [link] }), BASE + link);
});

test("does nothing where Amazon does not offer the filter", () => {
  assert.equal(visit("/s?k=roman&i=stripbooks", { links: ["/s?k=roman&rh=p_72%3A1"] }), null);
});

test("ignores other sites and links that only mention the ID", () => {
  assert.equal(
    visit("/s?k=tv", { links: [`https://example.com/s?k=tv&rh=${RH}`, "/s?k=tv&rnid=207300310031"] }),
    null,
  );
});

test("does not redirect an already filtered page", () => {
  assert.equal(visit(`/s?k=tv&rh=n%3A123%2C${RH}`, { links: [`/s?k=tv&rh=${RH}`] }), null);
});

test("stays off after unticking in Amazon's sidebar, and comes back for a new search", () => {
  const tab = new Map();
  const headphones = { links: [`/s?k=headphones&rh=${RH}`], tab };
  const filtered = visit("/s?k=headphones", headphones);
  assert.ok(filtered);
  assert.equal(visit(filtered, headphones), null);
  assert.equal(visit("/s?k=Headphones", { ...headphones, from: filtered }), null);
  const unfiltered = "/s?k=headphones&page=2&s=price-asc-rank";
  assert.equal(visit(unfiltered, { ...headphones, from: "/s?k=headphones" }), null);
  assert.equal(visit("/s?k=headphones", { ...headphones, from: "/dp/B000000000" }), null);
  assert.ok(visit("/s?k=tv", { links: [`/s?k=tv&rh=${RH}`], tab }));
});

test("turns on again when the same search is repeated without unticking", () => {
  const tab = new Map();
  const headphones = { links: [`/s?k=headphones&rh=${RH}`], tab };
  const filtered = visit("/s?k=headphones&ref=nb_sb_noss", headphones);
  assert.ok(filtered);
  assert.equal(visit(filtered, { ...headphones, from: "/s?k=headphones&ref=nb_sb_noss" }), null);
  const again = visit("/s?k=headphones&ref=nb_sb_noss", { ...headphones, from: "/dp/B000000000" });
  assert.ok(again);
  assert.equal(visit(again, headphones), null);
  assert.ok(visit("/s?k=headphones&i=electronics", { ...headphones, from: "/s?k=tv" }));
});

test("does not count a filtered page of another search or site as unticking", () => {
  const tab = new Map();
  const options = { links: [`/s?k=tv&rh=${RH}`], tab };
  assert.ok(visit("/s?k=tv", { ...options, from: `/s?k=phone&rh=${RH}` }));
  assert.ok(visit("/s?k=tv", { ...options, tab: new Map(), from: `https://example.com/s?k=tv&rh=${RH}` }));
});

test("does not redirect again if Amazon drops the filter", () => {
  const tab = new Map();
  const options = { links: [`/s?k=tv&rh=${RH}`], tab };
  assert.ok(visit("/s?k=tv", options));
  assert.equal(visit("/s?k=tv", { ...options, from: "/s?k=tv" }), null);
  assert.ok(visit("/s?k=tv", { ...options, from: "/dp/B000000000" }), "the guard only holds once");
});

test("shows the label only while the filter is on", () => {
  assert.ok(load(`/s?k=tv&rh=${RH}`).button);
  assert.ok(load(`/s?i=electronics&rh=${RH}`).button);
  assert.equal(load("/s?k=tv").button, undefined);
  assert.equal(load(`/stores/page?k=tv&rh=${RH}`).button, undefined);
});

test("the button removes only our filter, and it stays off", () => {
  const tab = new Map();
  const { button, assigned } = load(`/-/en/s?k=tv&rh=n%3A123%2C${RH}&page=3&s=price-asc-rank&ds=v1`, { tab });
  button.click();
  assert.deepEqual(assigned, [`${BASE}/-/en/s?k=tv&rh=n%3A123&s=price-asc-rank`]);
  assert.equal(visit(assigned[0], { links: [`/s?k=tv&rh=${RH}`], tab }), null);
  assert.equal(visit("/s?k=tv", { links: [`/s?k=tv&rh=${RH}`], tab, from: "/dp/B000000000" }), null);
});

test("the button drops an empty filter list", () => {
  const { button, assigned } = load(`/s?k=tv&rh=${RH}`);
  button.click();
  assert.deepEqual(assigned, [`${BASE}/s?k=tv`]);
});

test("does nothing outside search pages", () => {
  for (const path of ["/stores/page", "/-/en/stores/page", "/-/en/dp/s"]) {
    assert.equal(visit(`${path}?k=tv`, { links: [`/s?k=tv&rh=${RH}`] }), null);
  }
});

test("manifest patterns contain no query string, which Safari never matches", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "../extension/manifest.json"), "utf8"));
  for (const pattern of manifest.content_scripts[0].matches) assert.ok(!pattern.includes("?"), pattern);
});

test("takes each site's own filter value from the sidebar link", () => {
  const sites = {
    "https://www.amazon.com": "p_n_g-101015887018111%3A204376014011",
    "https://www.amazon.co.uk": "p_n_g-101015887018111%3A207300318031",
    "https://www.amazon.es": "p_n_g-101015887018111%3A207300302031",
  };
  for (const [site, rh] of Object.entries(sites)) {
    const link = `${site}/-/en/s?k=headphones&rh=${rh}`;
    assert.equal(visit(`${site}/-/en/s?k=headphones`, { links: [link] }), link);
    assert.ok(load(`${site}/s?k=tv&rh=${rh}`).button, site);
  }
});

test("the button removes whatever value the site uses", () => {
  const { button, assigned } = load("/s?k=tv&rh=n%3A123%2Cp_n_g-101015887018111%3A999");
  button.click();
  assert.deepEqual(assigned, [`${BASE}/s?k=tv&rh=n%3A123`]);
});

test("does nothing if the group offers more than one value", () => {
  const both = ["/s?k=tv&rh=p_n_g-101015887018111%3A1", "/s?k=tv&rh=p_n_g-101015887018111%3A2"];
  assert.equal(visit("/s?k=tv", { links: [both] }), null);
});

test("does nothing without a keyword", () => {
  assert.equal(visit("/s?i=electronics", { links: [`/s?i=electronics&rh=${RH}`] }), null);
});
