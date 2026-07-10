// Service worker: registers the content script on any self-hosted solidtime
// origins the user opted into (app.solidtime.io is handled statically by the
// manifest). Permissions for those origins are requested in the options page.
const CONTENT_FILES = {
    js: [
        'src/lib/settings.js',
        'src/lib/spa.js',
        'src/lib/api.js',
        'src/features/hideBilling.js',
        'src/features/totals.js',
        'src/features/projectFilter.js',
        'src/content.js',
    ],
    css: ['src/styles/tweaks.css'],
};
const DYNAMIC_ID = 'stut-extra-hosts';

async function syncDynamicRegistration() {
    const { extraHosts = [] } = await chrome.storage.sync.get({ extraHosts: [] });
    const matches = extraHosts
        .map((h) => h.replace(/\/+$/, ''))
        .filter(Boolean)
        .map((h) => h + '/*');

    try {
        const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [DYNAMIC_ID] });
        if (existing.length) {
            await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_ID] });
        }
    } catch {
        /* nothing registered yet */
    }

    if (!matches.length) return;

    // Only register for origins we actually have permission for.
    const granted = [];
    for (const m of matches) {
        const origin = m.replace(/\*$/, '*');
        if (await chrome.permissions.contains({ origins: [origin] })) granted.push(m);
    }
    if (!granted.length) return;

    await chrome.scripting.registerContentScripts([
        {
            id: DYNAMIC_ID,
            matches: granted,
            js: CONTENT_FILES.js,
            css: CONTENT_FILES.css,
            runAt: 'document_start',
        },
    ]);
}

chrome.runtime.onInstalled.addListener(syncDynamicRegistration);
chrome.runtime.onStartup.addListener(syncDynamicRegistration);
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.extraHosts) syncDynamicRegistration();
});
