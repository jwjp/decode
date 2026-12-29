# Contributing

Thanks for your interest in contributing. For bugs or feature ideas, open a GitHub Issue with steps to reproduce the problem and the expected result.

To contribute code, fork the repository, work on a separate branch, and open a pull request.

```bash
npm install
npm test
npx playwright install chromium firefox webkit
npm run test:e2e
```

The browser tests in `e2e/` build the site and run against the result. To test in one browser only, run `npm run test:e2e -- --project=chromium`. To use an installed browser for it instead of downloading one, set `PLAYWRIGHT_CHANNEL` to `msedge` or `chrome`.

Add new decoders as pure functions in `src/decoders.js`, then add their names, descriptions, and examples for both languages in `src/content.js`, and add its page text to `guides` in `src/pages.js` and `encodeGuides` in `src/encode-guides.js`. Each format gets static decoder and encoder pages in each language at build time. Add a rule to `src/detect.js` so the format can be suggested. Options go in `src/options.js`. Include tests for valid and invalid input. Decoder functions should throw errors with stable codes; map each code to English and Korean messages in the UI.

All decoding happens in the browser. Please discuss any change that would send input text to an external service in an Issue first.
