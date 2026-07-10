// Shared settings store built on chrome.storage.
// Feature flags live in storage.sync (roam across machines); the optional API
// token lives in storage.local (never synced).
(function () {
    const STUT = (window.STUT = window.STUT || {});

    const DEFAULTS = {
        hideBilling: true,
        prominentTotals: true,
        summaryBar: true,
        projectFilter: true,
        // Extra self-hosted origins the user opted the extension into, e.g.
        // "https://time.example.com". app.solidtime.io is always covered.
        extraHosts: [],
    };

    const settings = {
        DEFAULTS,

        async getAll() {
            const stored = await chrome.storage.sync.get(DEFAULTS);
            return { ...DEFAULTS, ...stored };
        },

        async get(key) {
            const stored = await chrome.storage.sync.get({ [key]: DEFAULTS[key] });
            return stored[key];
        },

        async set(patch) {
            await chrome.storage.sync.set(patch);
        },

        async getToken() {
            const { apiToken } = await chrome.storage.local.get({ apiToken: '' });
            return apiToken;
        },

        async setToken(token) {
            await chrome.storage.local.set({ apiToken: token || '' });
        },

        // Subscribe to flag changes. Callback receives the full settings object.
        onChange(callback) {
            chrome.storage.onChanged.addListener(async (changes, area) => {
                if (area === 'sync') {
                    callback(await settings.getAll());
                }
            });
        },
    };

    STUT.settings = settings;
})();
