# Solidtime UI Tweaks

A small Chrome extension (Manifest V3) that fixes a few day-to-day UX rough
edges in [solidtime](https://solidtime.io) — the open-source time tracker — by
layering tweaks on top of the web app. It talks only to solidtime's own public
API and DOM; it is **not affiliated with the solidtime project**.

## What it does

| Tweak | What you get |
| --- | --- |
| **Hide billing & currency** | Removes the billable/`$`/`€` toggle from every time entry row and other cost clutter, for people who track time without invoicing. |
| **Today / week summary bar** | A compact bar on the Time page showing your total tracked time **today** and **this week**, Clockify-style. Data comes from the solidtime API. |
| **Emphasise day totals** | Makes the existing per-day total in each day heading stand out. |
| **Project filter on Time** *(beta)* | Adds a project dropdown to the Time page and filters entries in place. solidtime only offers filtering on the Reporting tab. |

Each tweak can be toggled from the extension popup.

These address existing community requests:
[#377 disable/hide billing](https://github.com/solidtime-io/solidtime/discussions/377)
and [#927 show totals](https://github.com/solidtime-io/solidtime/discussions/927).

## Install (unpacked)

1. Get the code — either `git clone` this repo, or download the zip from the
   [latest release](https://github.com/Siyet/solidtime-ui-tweaks/releases/latest)
   and unzip it.
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** → select the folder.
4. Open [app.solidtime.io](https://app.solidtime.io) and reload the tab.

Use the toolbar popup to turn tweaks on/off. Reload the solidtime tab after
changing a setting.

## Self-hosted solidtime

`app.solidtime.io` works out of the box. For your own instance, open the
extension's **Options** page, add your origin (e.g. `https://time.example.com`),
and approve the permission prompt.

## Privacy

- No analytics, no external servers. Everything runs in your browser.
- The summary bar reuses your existing solidtime login session. If session
  auth is unavailable, you can optionally paste a personal API token in Options;
  it is stored in `chrome.storage.local` (local only, never synced).

## Compatibility & stability

The extension anchors on solidtime's most stable hooks — `aria-label`s and
`data-testid`s from its Vue components — and avoids churn-prone Tailwind
classes. Still, solidtime is a moving target: a frontend change may break a
selector. Selectors are centralised (`src/styles/tweaks.css`,
`src/features/*.js`) so fixes are usually a one-liner. Issues and PRs welcome.

Verified against solidtime as of July 2026.

## How it works

- `src/styles/tweaks.css` — declarative hiding + styling, gated by classes on
  `<html>`.
- `src/features/hideBilling.js` — toggles the hide-billing class.
- `src/features/totals.js` — injects the summary bar; totals via `src/lib/api.js`.
- `src/features/projectFilter.js` — the Time-page project filter.
- `src/lib/spa.js` — reacts to solidtime's client-side navigation and DOM updates.
- `src/background.js` — registers the content script on opted-in self-hosted origins.

## Relationship to solidtime's license

solidtime is AGPL-3.0. This extension does not include or modify any solidtime
source code — it interacts with the running app over the network API and the
rendered DOM — so it is an independent work, released here under the MIT license.

## License

[MIT](LICENSE)
