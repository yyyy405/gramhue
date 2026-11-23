# Gramhue

Gramhue is a Chrome extension for learning English while reading Japanese web pages. It replaces selected Japanese nouns from its built-in dictionary with English words and colors English words by part of speech.

The extension also saves encountered English sentences locally for a part-of-speech quiz. The word replacement is dictionary-based; it does not translate entire web pages.

## Install locally

1. Open `chrome://extensions` in Chrome.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select the `extension/` directory.

## Develop

Run `npm ci` to install dependencies. Run `npm run build:browser` after changing the browser NLP entry point in `src/translation-browser.js`. The generated bundle is stored at `extension/bundle.js`.

## License

The project code is licensed under ISC. See [LICENSE](LICENSE). The bundled winkNLP and English model are licensed under MIT; see [licenses](licenses).
