// Helpers for living inside solidtime's Vue/Inertia single-page app: the page
// never does a full reload, so features must react to DOM mutations and
// client-side navigations rather than run once on load.
(function () {
    const STUT = (window.STUT = window.STUT || {});

    let urlListeners = [];
    let lastUrl = location.href;

    function emitUrlChange() {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            urlListeners.forEach((fn) => fn(lastUrl));
        }
    }

    // Patch the history API + listen to popstate to catch SPA route changes.
    function installUrlWatch() {
        const wrap = (type) => {
            const orig = history[type];
            return function () {
                const ret = orig.apply(this, arguments);
                queueMicrotask(emitUrlChange);
                return ret;
            };
        };
        history.pushState = wrap('pushState');
        history.replaceState = wrap('replaceState');
        window.addEventListener('popstate', emitUrlChange);
    }

    const spa = {
        // Run cb now (if DOM ready) and after every SPA navigation.
        onRoute(cb) {
            urlListeners.push(cb);
            if (document.readyState !== 'loading') {
                cb(location.href);
            } else {
                document.addEventListener('DOMContentLoaded', () => cb(location.href));
            }
        },

        // Fire cb (debounced) on any subtree mutation of <body>. Returns the
        // observer so callers can disconnect if needed.
        onMutate(cb, { debounce = 150 } = {}) {
            let timer = null;
            const observer = new MutationObserver(() => {
                clearTimeout(timer);
                timer = setTimeout(cb, debounce);
            });
            const start = () =>
                observer.observe(document.body, { childList: true, subtree: true });
            if (document.body) start();
            else document.addEventListener('DOMContentLoaded', start);
            return observer;
        },

        // Resolve once a matching element appears, or null after timeout.
        waitFor(selector, { timeout = 8000 } = {}) {
            return new Promise((resolve) => {
                const found = document.querySelector(selector);
                if (found) return resolve(found);
                const observer = new MutationObserver(() => {
                    const el = document.querySelector(selector);
                    if (el) {
                        observer.disconnect();
                        resolve(el);
                    }
                });
                const start = () =>
                    observer.observe(document.body, { childList: true, subtree: true });
                if (document.body) start();
                else document.addEventListener('DOMContentLoaded', start);
                setTimeout(() => {
                    observer.disconnect();
                    resolve(null);
                }, timeout);
            });
        },

        pathname() {
            return location.pathname;
        },
    };

    installUrlWatch();
    STUT.spa = spa;
})();
