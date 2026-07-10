// P2 - hide billing / currency clutter.
// Pure declarative: we toggle a class on <html> and let tweaks.css do the
// hiding. No DOM walking, so nothing to re-run on navigation.
(function () {
    const STUT = (window.STUT = window.STUT || {});
    const CLASS = 'stut-hide-billing';

    STUT.hideBilling = {
        apply(enabled) {
            const root = document.documentElement;
            if (enabled) root.classList.add(CLASS);
            else root.classList.remove(CLASS);
        },
    };
})();
