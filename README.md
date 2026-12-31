# Premium Brands for Amazon

[![Test](https://github.com/kovaacs/premium-brands-for-amazon/actions/workflows/test.yml/badge.svg)](https://github.com/kovaacs/premium-brands-for-amazon/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4)
![Chrome](https://img.shields.io/badge/Chrome-supported-4285F4?logo=googlechrome&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-supported-FF7139?logo=firefoxbrowser&logoColor=white)
![Safari](https://img.shields.io/badge/Safari-supported-006CFF?logo=safari&logoColor=white)

Hides the junk brands when you search on amazon.de, amazon.com, amazon.co.uk or amazon.es. For Chrome, Firefox and Safari.

Amazon's search results are full of no-name brands you've never heard of. Amazon has its own filter against that, "Premium Brands", but you have to tick it again for every search. This extension ticks it for you.

**It can be too strict.** Amazon decides what counts as a premium brand, not this extension, so good smaller brands may disappear too. When that happens, one click shows all results again.

## How it behaves

- It only acts where Amazon offers the filter in the sidebar. The page may show unfiltered for a moment first.
- While the filter is on, a small label in the bottom left corner says so. Click **Show all results** there to turn it off.
- If you turn the filter off, it stays off for that search in that tab. A different search turns it on again.
- It works on amazon.de, amazon.com, amazon.co.uk and amazon.es. Other Amazon sites can be added if someone tests them and [sends a pull request](CONTRIBUTING.md#other-amazon-sites).
- It collects no data.

**This is an unofficial project. It is not affiliated with, endorsed by or sponsored by Amazon.** Amazon and related marks are trademarks of Amazon.com, Inc. or its affiliates.

![Search results on amazon.de with the label "Premium Brands filter is on" and a "Show all results" button](store/screenshot-1280x800.png)

## Install

Download this repository first (**Code > Download ZIP**, then unzip it) and keep the folder, because Chrome loads the extension from it.

### Chrome
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.

### Firefox
Temporary, until Firefox restarts: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and choose `extension/manifest.json`.

A permanent version for Firefox Add-ons is waiting for Mozilla's approval.

### Safari
1. Open `safari/Premium Brands/Premium Brands.xcodeproj` in Xcode.
2. For both targets, choose your team under **Signing & Capabilities**.
3. Press **Run**.
4. In Safari, open **Settings > Extensions**, turn on **Premium Brands for Amazon** and allow it on the Amazon sites. If it isn't allowed yet, click its toolbar icon and then **Allow on Amazon**.

Safari uses the files in `extension`, so run the app again after changing them.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

See the [privacy policy](PRIVACY.md).

## License

[MIT](LICENSE)
