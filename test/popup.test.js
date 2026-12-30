const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (file) => fs.readFileSync(path.join(__dirname, "../extension", file), "utf8");
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** @param {{ allowed?: boolean, grants?: boolean, tabUrl?: string }} [options] */
async function openPopup({ allowed = false, grants = true, tabUrl } = {}) {
  const status = { textContent: "" };
  const button = { hidden: false, addEventListener: (_type, fn) => { button.click = fn; } };
  const requested = [];
  const reloaded = [];
  vm.runInNewContext(read("popup.js"), {
    document: { getElementById: (id) => ({ status, allow: button })[id] },
    browser: {
      runtime: { getManifest: () => JSON.parse(read("manifest.json")) },
      permissions: {
        contains: async () => allowed,
        request: async ({ origins }) => { requested.push(...origins); return grants; },
      },
      tabs: { query: async () => [{ id: 7, url: tabUrl }], reload: async (id) => reloaded.push(id) },
    },
  });
  await settle();
  return { status, button, requested, reloaded };
}

test("hides the button when access is already allowed", async () => {
  const { button, status } = await openPopup({ allowed: true });
  assert.equal(button.hidden, true);
  assert.match(status.textContent, /is on/);
});

test("asks for a declared site, then reloads an open Amazon page", async () => {
  const popup = await openPopup({ tabUrl: "https://www.amazon.de/s?k=tv" });
  assert.equal(popup.button.hidden, false);
  await popup.button.click();
  assert.deepEqual(popup.requested, JSON.parse(read("manifest.json")).host_permissions);
  assert.equal(popup.button.hidden, true);
  assert.deepEqual(popup.reloaded, [7]);
});

test("reloads an open page on every declared Amazon site", async () => {
  for (const tabUrl of ["https://www.amazon.com/s?k=tv", "https://www.amazon.co.uk/-/en/s?k=tv"]) {
    const popup = await openPopup({ tabUrl });
    await popup.button.click();
    assert.deepEqual(popup.reloaded, [7], tabUrl);
  }
});

test("does not reload lookalike hosts", async () => {
  const popup = await openPopup({ tabUrl: "https://www.amazon.com.example.org/s?k=tv" });
  await popup.button.click();
  assert.deepEqual(popup.reloaded, []);
});

test("does not reload other sites", async () => {
  const popup = await openPopup({ tabUrl: undefined });
  await popup.button.click();
  assert.deepEqual(popup.reloaded, []);
});

test("keeps the button and explains when access is refused", async () => {
  const popup = await openPopup({ grants: false });
  await popup.button.click();
  assert.equal(popup.button.hidden, false);
  assert.match(popup.status.textContent, /wasn't allowed/);
});

test("every file the manifest refers to exists", () => {
  const { icons, action, content_scripts: [script] } = JSON.parse(read("manifest.json"));
  for (const file of [...Object.values(icons), action.default_popup, ...script.js]) assert.ok(read(file).length, file);
});
