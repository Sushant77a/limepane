# Third-party licenses

The Linux bundle includes the project license as `LICENSE-LIMEPANE.md`. Electron's `LICENSE` and `LICENSES.chromium.html` are in the bundle root.

- `renderer.md` contains the licenses for the renderer's JavaScript, icons, and fonts. The frontend build generates it from the installed packages.
- The app icon at `frontend/assets/jarvis.png` uses the [Lucide Atom glyph](https://lucide.dev/icons/atom). Its upstream notice is in [`lucide/LICENSE.txt`](lucide/LICENSE.txt).
- Runtime npm packages carry their license files under `resources/app/node_modules`.
- `tesseract-models/` contains the Apache 2.0 license from the [upstream training data used by `@tesseract.js-data/eng`](https://github.com/naptha/tessdata/blob/806cd9adc8c6e8abc11c782db1818c990576bebc/LICENSE).
- `tesseract-wasm/` contains the notices for [Tesseract.js Core 7.0.0's native dependencies](https://github.com/naptha/tesseract.js-core/tree/v7.0.0/third_party) and the [Emscripten 4.0.15 toolchain](https://github.com/emscripten-core/emscripten/tree/4.0.15) used to compile them. This software is based in part on the work of the Independent JPEG Group.
- `tr46/` contains the [tr46 MIT license](https://github.com/jsdom/tr46/blob/v5.1.1/LICENSE.md) and the terms for its [Unicode 8.0 IDNA mapping data](https://www.unicode.org/Public/idna/8.0.0/IdnaMappingTable.txt), copyright (c) 1991–2015 Unicode, Inc. The package's mapping table converts that data to JSON.
