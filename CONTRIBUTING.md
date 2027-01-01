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

- `extension/content.js` runs on search pages. It finds Amazon's own Premium Brands link in the sidebar and follows it on every search, unless the user turned the filter off for that search in that tab (with the label's button, or by unticking it, which it notices from the referrer). It also shows the label with the off button.
- `extension/popup.html` and `popup.js` ask for access to the Amazon sites, which Safari doesn't do by itself.
- `safari/` is a small Mac app that wraps the files in `extension`.
- `store/` holds the store texts and images.

Things that are easy to break:

- **Don't force the filter on by editing the URL.** Where Amazon doesn't offer it, such as for books, that hides almost all results.
- **Don't put a `?` in the manifest's URL patterns.** Safari never matches them.
- **New files in `extension` must also be added to the Xcode project,** or the Safari app won't include them.
- **Keep it private and small.** No tracking, no network requests, no extra permissions and no runtime dependencies.

## If the filter stops working

Amazon may have renamed the filter group. Tick Premium Brands by hand and look at the `p_n_g-…:…` part of `rh` in the address. If the part before the `:` is no longer `p_n_g-101015887018111`, update `GROUP` in `extension/content.js` and the IDs in `test/content.test.js`. The value after the `:` differs from site to site and is taken from the page, so it needs no change.

## Other Amazon sites

amazon.de, amazon.com, amazon.co.uk and amazon.es work today. Pull requests for other sites are welcome if you can test them yourself:

1. Check that the site has a Premium Brands filter, or its local equivalent.
2. Tick it and check that `rh` in the address starts with `p_n_g-101015887018111:`. If the site uses a different group, it needs more than this list.
3. Add the site's address to `matches` and `host_permissions` in `extension/manifest.json`. The popup reads the sites from the manifest.
4. Update the tests, and the texts that list the sites, including the privacy policy.
5. Try it on the real site: the filter turns on, **Show all results** turns it off, and a new search turns it on again. Say in the pull request which site and browsers you tested.

## Pull requests

- Add or update a test for any change in behaviour.
- Say which browsers you tried it in on the real Amazon sites. The tests only use simulated pages.
- To build the Safari app, pick your own team in Xcode, but leave that change out of your commit. The project file needs a recent Xcode; it was made with 27.3.

## Releasing (maintainer)

1. Raise `version` in `extension/manifest.json` and update the release notes in `store/firefox-listing.json`.
2. Keep the texts in `store/listing.md` and `store/firefox-listing.json` the same.
3. Run `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. The package is saved in `web-ext-artifacts`.
4. Submit it to each store. For Firefox, set `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`, then run
   `npx web-ext sign --source-dir extension --channel listed --amo-metadata store/firefox-listing.json --approval-timeout 0`.
5. To change only the Firefox listing, run `node store/update-firefox-listing.mjs` with the same two variables.
