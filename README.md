# Gramhue

Gramhue is a Chrome extension for learning English while reading Japanese web pages. It replaces selected Japanese nouns from its built-in dictionary with English words and colors English words by part of speech.

Gramhue saves up to 200 English sentences from visited pages in the browser for the part-of-speech quiz. Word replacement uses the built-in dictionary.

The quiz uses the Flesch Reading Ease score from text-readability to estimate how easy the sentence is to read. A score of 70 or higher is basic, 60 to below 70 is standard, and below 60 is advanced. Study shows the number of answers and the accuracy for each difficulty.

## Install locally

1. Open `chrome://extensions` in Chrome.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select the `extension/` directory.

## Develop

Run `npm ci` to install dependencies and `npm run build:browser` to rebuild the extension bundles. The generated files are `extension/bundle.js` and `extension/study/readability.bundle.js`.

## License

The project code is licensed under ISC. See [LICENSE](LICENSE). The license notices for the bundled dependencies are in [THIRD_PARTY_NOTICES.txt](extension/THIRD_PARTY_NOTICES.txt).
