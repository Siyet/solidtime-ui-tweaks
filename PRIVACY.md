# Privacy Policy — Solidtime UI Tweaks

_Last updated: 2026-07-10_

Solidtime UI Tweaks is a browser extension that adjusts the user interface of
the solidtime web app. Privacy is simple: **the extension does not collect,
transmit, or sell any data.** There are no analytics, no tracking, and no
external servers operated by this extension.

## What the extension accesses

- **Your solidtime pages.** The extension runs only on `app.solidtime.io` (and
  any self-hosted solidtime origin you explicitly add). It reads and restyles
  page content to hide billing elements, show totals, and filter the Time list.
- **Your solidtime API, using your own session.** To calculate the "Today / this
  week" totals, the extension calls solidtime's own API from your browser, reusing
  your existing login. Results are shown in the page and are never sent anywhere else.
- **Settings.** Your feature toggles are stored with `chrome.storage.sync` so they
  roam across your Chrome profile. An optional API token, if you choose to enter
  one, is stored with `chrome.storage.local` on your device only and is never synced.

## What the extension does NOT do

- It does not send your time entries, tokens, or any personal data to the author
  or to any third party.
- It does not use analytics, advertising, or fingerprinting.
- It does not run on any website other than the solidtime origins described above.

## Data retention

All data stays in your browser. Uninstalling the extension removes its stored
settings and token.

## Contact

Questions or concerns: open an issue at
<https://github.com/Siyet/solidtime-ui-tweaks/issues>.
