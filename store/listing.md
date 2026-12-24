# Store listing

## Both stores

**Name:** Premium Brands for Amazon

**Summary:** Hides junk brands on amazon.de by turning on Amazon's own Premium Brands filter. Unofficial, not affiliated with Amazon.

**Description:**

Hides the junk brands when you search on amazon.de.

Amazon's search results are full of no-name brands you've never heard of. Amazon has its own filter against that, "Premium Brands", but you have to tick it again for every search. This extension ticks it for you.

- Search as usual. If Amazon offers the Premium Brands filter for that search, it is turned on automatically.
- A small label shows when the filter is on. Click "Show all results" to turn it off for that search. A different search turns it on again.
- If Amazon doesn't offer the filter, nothing changes.

It can be too strict: Amazon decides what counts as a premium brand, not this extension, so good smaller brands may disappear too. One click shows all results again.

Works only on amazon.de, in any display language. Other Amazon sites could be supported if someone tests them and sends a pull request on GitHub.

It collects no data and only has access to amazon.de. The source code is open: https://github.com/kovaacs/premium-brands-for-amazon

This is an unofficial project. It is not affiliated with, endorsed by or sponsored by Amazon.

**Category:** Shopping

**Support:** https://github.com/kovaacs/premium-brands-for-amazon/issues

**Privacy policy:** https://github.com/kovaacs/premium-brands-for-amazon/blob/main/PRIVACY.md

## Chrome only

**Images:** icon `extension/icon-128.png`, small promo tile `store/chrome-promo-440x280.png`, screenshot `store/screenshot-1280x800.png`.

**Single purpose:** Turns on Amazon's Premium Brands search filter by default on amazon.de.

**Host permission reason:** The extension runs on amazon.de search pages to find Amazon's own Premium Brands filter link and open it, and to show a label with an off button while the filter is on. It needs no access to any other site.

**Remote code:** No.

**Data usage:** Tick none of the data types. Nothing is collected or sent.

## Firefox only

**License:** MIT

**Source code needed:** No. The code is not minified or generated.

**Notes for reviewers:** To test, search for "headphones" on https://www.amazon.de. The page reloads with Premium Brands ticked in the sidebar. A label in the bottom left corner says the filter is on. Click "Show all results" there, and it stays off for that search.
