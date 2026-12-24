// Sends the texts in firefox-listing.json, the icon and the screenshot to the existing Firefox Add-ons listing.
// Needs WEB_EXT_API_KEY and WEB_EXT_API_SECRET. Doesn't submit a new version.
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const { WEB_EXT_API_KEY: key, WEB_EXT_API_SECRET: secret } = process.env;
if (!key || !secret) throw new Error("Set WEB_EXT_API_KEY and WEB_EXT_API_SECRET first.");

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const { version, ...listing } = readJson("firefox-listing.json");
const { id } = readJson("../extension/manifest.json").browser_specific_settings.gecko;

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const createToken = () => {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ iss: key, jti: randomUUID(), iat: now, exp: now + 60 })}`;
  return `${unsigned}.${createHmac("sha256", secret).update(unsigned).digest("base64url")}`;
};

const send = async (what, method, path, body) => {
  const isForm = body instanceof FormData;
  const response = await fetch(`https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(id)}/${path}`, {
    method,
    headers: { Authorization: `JWT ${createToken()}`, ...(!isForm && { "Content-Type": "application/json" }) },
    body: isForm ? body : JSON.stringify(body),
  });
  if (!response.ok) {
    console.error(`Mozilla refused the ${what} (${response.status}):`, await response.text());
    process.exit(1);
  }
  console.log(`Updated the ${what}.`);
  return response.json();
};

// Mozilla only accepts images as separate form uploads.
const imageForm = (field, path) => {
  const form = new FormData();
  form.set(field, new Blob([readFileSync(new URL(path, import.meta.url))], { type: "image/png" }), "image.png");
  return form;
};

const { previews } = await send("texts", "PATCH", "", listing);
await send("icon", "PATCH", "", imageForm("icon", "../extension/icon-128.png"));
if (previews?.length) console.log("Kept the existing screenshot. To replace it, delete it on the website first.");
else await send("screenshot", "POST", "previews/", imageForm("image", "screenshot-1280x800.png"));

// Last, because Mozilla's documentation doesn't list this field as editable.
const { support_url: support } = await send("support website", "PATCH", "", {
  support_url: { "en-US": `${listing.homepage["en-US"]}/issues` },
});
if (!support) console.log("Mozilla ignored the support website. Set it by hand on the edit page.");
