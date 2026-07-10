// Entry point: wire settings -> features and keep them in sync with the SPA.
(function () {
    const STUT = window.STUT;
    if (!STUT || STUT._booted) return;
    STUT._booted = true;

    function applyAll(settings) {
        try {
            STUT.hideBilling.apply(settings.hideBilling);
            STUT.totals.apply(settings.summaryBar || settings.prominentTotals);
            STUT.projectFilter.apply(settings.projectFilter);
        } catch (e) {
            console.debug('[solidtime-ui-tweaks] apply failed', e);
        }
    }

    function onDomChange() {
        try {
            STUT.totals.onDomChange();
            STUT.projectFilter.onDomChange();
        } catch (e) {
            console.debug('[solidtime-ui-tweaks] dom sync failed', e);
        }
    }

    async function boot() {
        const settings = await STUT.settings.getAll();
        applyAll(settings);

        STUT.settings.onChange((updated) => applyAll(updated));

        // Re-sync injected UI after client-side navigations and DOM updates.
        STUT.spa.onRoute(() => setTimeout(onDomChange, 200));
        STUT.spa.onMutate(onDomChange, { debounce: 250 });
    }

    boot();
})();
