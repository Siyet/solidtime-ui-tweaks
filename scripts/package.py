#!/usr/bin/env python3
"""Build the Chrome Web Store zip.

Uses store/manifest.store.json (narrowed permissions for faster review) as the
package manifest and bundles only the files the extension needs at runtime.

Usage: python scripts/package.py
Output: dist/solidtime-ui-tweaks-<version>.zip
"""
import json
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (source path, path inside the zip)
INCLUDE = [
    ("store/manifest.store.json", "manifest.json"),
    ("src/lib/settings.js", "src/lib/settings.js"),
    ("src/lib/spa.js", "src/lib/spa.js"),
    ("src/lib/api.js", "src/lib/api.js"),
    ("src/features/hideBilling.js", "src/features/hideBilling.js"),
    ("src/features/totals.js", "src/features/totals.js"),
    ("src/features/projectFilter.js", "src/features/projectFilter.js"),
    ("src/content.js", "src/content.js"),
    ("src/styles/tweaks.css", "src/styles/tweaks.css"),
    ("popup/popup.html", "popup/popup.html"),
    ("popup/popup.css", "popup/popup.css"),
    ("popup/popup.js", "popup/popup.js"),
    ("options/options.html", "options/options.html"),
    ("options/options.css", "options/options.css"),
    ("options/options.js", "options/options.js"),
    ("icons/icon-16.png", "icons/icon-16.png"),
    ("icons/icon-32.png", "icons/icon-32.png"),
    ("icons/icon-48.png", "icons/icon-48.png"),
    ("icons/icon-128.png", "icons/icon-128.png"),
]


def main():
    manifest = json.load(open(os.path.join(ROOT, "store/manifest.store.json"), encoding="utf-8"))
    version = manifest["version"]
    dist = os.path.join(ROOT, "dist")
    os.makedirs(dist, exist_ok=True)
    out = os.path.join(dist, f"solidtime-ui-tweaks-{version}.zip")

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for src, arc in INCLUDE:
            path = os.path.join(ROOT, src)
            if not os.path.exists(path):
                raise SystemExit(f"missing file: {src}")
            zf.write(path, arc)

    print(f"built {os.path.relpath(out, ROOT)} ({os.path.getsize(out)} bytes, {len(INCLUDE)} files)")


if __name__ == "__main__":
    main()
