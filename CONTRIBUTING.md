# Contributing

Bug reports, fixes and support for more Amazon sites are welcome. For anything bigger than a small fix, please open an issue first.

## Set up

You need [Node.js](https://nodejs.org) 22 or newer.

    npm ci
    npm run typecheck
    npm test
    npm run lint

Then load the `extension` folder in your browser as described in the [README](README.md#install). There is no build step: reload the extension after each change.

## How it works

- `extension/content.js` runs on search pages. It finds Amazon's own Premium Brands link in the sidebar and follows it, once per search and tab. It also shows the label with the off button.
- `extension/popup.html` and `popup.js` ask for access to amazon.de, which Safari doesn't do by itself.
- `safari/` is a small Mac app that wraps the files in `extension`.
- `store/` holds the store texts and images.

Things that are easy to break:

- **Don't force the filter on by editing the URL.** Where Amazon doesn't offer it, such as for books, that hides almost all results.
- **Don't put a `?` in the manifest's URL patterns.** Safari never matches them.
- **New files in `extension` must also be added to the Xcode project,** or the Safari app won't include them.
- **Keep it private and small.** No tracking, no network requests, no extra permissions and no runtime dependencies.

## If the filter stops working

Amazon may have changed its ID. Tick Premium Brands by hand, copy the `p_n_g-…:…` part of `rh` from the address, and update `FILTER` in `extension/content.js` and the IDs in `test/content.test.js`.

## Other Amazon sites

Only amazon.de works today, because it's the only site that has been tested. Pull requests for other sites are welcome if you can test them yourself:

1. Check that the site has a Premium Brands filter, or its local equivalent.
2. Tick it and copy the `p_n_g-…:…` part of `rh` from the address. The ID may differ from amazon.de.
3. Add the site's address to `matches` and `host_permissions` in `extension/manifest.json`, and to `extension/popup.js`.
4. Make `extension/content.js` use the right ID for each site. It only knows one so far.
5. Update the tests, and the texts that say amazon.de only, including the privacy policy.
6. Try it on the real site: the filter turns on, **Show all results** turns it off, and a new search turns it on again. Say in the pull request which site and browsers you tested.

## Pull requests

- Add or update a test for any change in behaviour.
- Say which browsers you tried it in on the real amazon.de. The tests only use simulated pages.
- To build the Safari app, pick your own team in Xcode, but leave that change out of your commit. The project file needs a recent Xcode; it was made with 27.3.

## Releasing (maintainer)

1. Raise `version` in `extension/manifest.json` and update the release notes in `store/firefox-listing.json`.
2. Keep the texts in `store/listing.md` and `store/firefox-listing.json` the same.
3. Run `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. The package is saved in `web-ext-artifacts`.
4. Submit it to each store. For Firefox, set `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`, then run
   `npx web-ext sign --source-dir extension --channel listed --amo-metadata store/firefox-listing.json --approval-timeout 0`.
5. To change only the Firefox listing, run `node store/update-firefox-listing.mjs` with the same two variables.
