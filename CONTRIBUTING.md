# Contributing

Thanks for helping out. This extension is intentionally small and dependency-free
(plain JS, no build step) so it stays easy to audit and to fix when solidtime's
frontend changes.

## Development

1. `chrome://extensions` → Developer mode → **Load unpacked** → this folder.
2. Edit files directly. After changes, hit the reload icon on the extension card,
   then reload your solidtime tab.
3. There is no bundler. Content-script files share one scope via the `window.STUT`
   namespace and load in the order listed in `manifest.json`.

## When a selector breaks

solidtime updates its UI regularly. If a tweak stops working:

- Prefer stable anchors: `data-testid="..."` and `aria-label="..."`. Avoid
  Tailwind utility classes — they change often.
- Selectors live in `src/styles/tweaks.css` and the `src/features/*.js` files.
- Note the solidtime version you tested against in your PR.

## Scope

Keep features opt-in and defensive — a tweak must never break the underlying app.
Wrap DOM work in try/catch and degrade to a no-op when an element is missing.

## Code style

- 4-space indent, single quotes, semicolons (matches the existing files).
- No new runtime dependencies.
