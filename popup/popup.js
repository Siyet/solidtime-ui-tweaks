const DEFAULTS = {
    hideBilling: true,
    prominentTotals: true,
    summaryBar: true,
    projectFilter: true,
};

async function load() {
    const stored = await chrome.storage.sync.get(DEFAULTS);
    document.querySelectorAll('input[data-key]').forEach((input) => {
        const key = input.dataset.key;
        input.checked = !!stored[key];
        input.addEventListener('change', () => {
            chrome.storage.sync.set({ [key]: input.checked });
        });
    });
}

document.getElementById('open-options').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
});

load();
