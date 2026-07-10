// P3 - make day/week totals prominent, Clockify-style.
//   * inject a "Today / This week" summary bar (data from the solidtime API,
//     robust against DOM churn)
//   * best-effort: emphasise the existing per-day total in each day heading
(function () {
    const STUT = (window.STUT = window.STUT || {});

    const BAR_ID = 'stut-summary-bar';
    let refreshTimer = null;
    let enabled = false;

    function secondsToHM(seconds) {
        const s = Math.max(0, Math.round(seconds || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        if (h && m) return `${h}h ${m}m`;
        if (h) return `${h}h`;
        return `${m}m`;
    }

    // solidtime's time-entry filters require Y-m-d\TH:i:s\Z with NO milliseconds;
    // Date#toISOString() adds them, which yields a 422.
    function iso(date) {
        return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
    }

    function startOfTodayUtc() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return iso(d);
    }

    function startOfWeekUtc() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        // Week starts Monday (solidtime default for this workspace).
        const day = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
        d.setDate(d.getDate() - day);
        return iso(d);
    }

    function nowUtc() {
        return iso(new Date());
    }

    function isTimePage() {
        // The Time list renders time_entry_row items; use their presence as a
        // route-agnostic signal so we don't depend on exact URL paths.
        return !!document.querySelector('[data-testid="time_entry_row"]');
    }

    function findListContainer() {
        const firstRow = document.querySelector('[data-testid="time_entry_row"]');
        if (!firstRow) return null;
        // Walk up to a container that spans the whole list (parent of the first
        // day heading). Two levels up is where headings + rows are siblings.
        let node = firstRow.parentElement;
        // Prefer a scroll/main region if we can find one.
        return node;
    }

    function ensureBar() {
        let bar = document.getElementById(BAR_ID);
        if (bar) return bar;
        const container = findListContainer();
        if (!container || !container.parentElement) return null;
        bar = document.createElement('div');
        bar.id = BAR_ID;
        bar.innerHTML = `
            <div class="stut-metric"><span class="stut-label">Today</span><span class="stut-value" data-slot="today">-</span></div>
            <div class="stut-metric"><span class="stut-label">This week</span><span class="stut-value" data-slot="week">-</span></div>
            <div class="stut-spacer"></div>`;
        container.parentElement.insertBefore(bar, container);
        return bar;
    }

    function removeBar() {
        const bar = document.getElementById(BAR_ID);
        if (bar) bar.remove();
    }

    async function refresh() {
        if (!enabled || !isTimePage()) return;
        const bar = ensureBar();
        if (!bar) return;
        try {
            const [today, week] = await Promise.all([
                STUT.api.durationBetween(startOfTodayUtc(), nowUtc()),
                STUT.api.durationBetween(startOfWeekUtc(), nowUtc()),
            ]);
            if (today) bar.querySelector('[data-slot="today"]').textContent = secondsToHM(today.total);
            if (week) bar.querySelector('[data-slot="week"]').textContent = secondsToHM(week.total);
            // If the API is unreachable, leave the previous values in place.
        } catch {
            /* keep last known values; never break the page */
        }
    }

    // Best-effort: bold the per-day total already present in each day heading.
    function emphasiseDayTotals() {
        const rows = document.querySelectorAll('[data-testid="time_entry_row"]');
        const headings = new Set();
        rows.forEach((row) => {
            let el = row.previousElementSibling;
            while (el && el.matches('[data-testid="time_entry_row"]')) {
                el = el.previousElementSibling;
            }
            if (el) headings.add(el);
        });
        headings.forEach((h) => {
            const span = h.querySelector('.font-medium');
            if (span) span.classList.add('stut-day-total');
        });
    }

    STUT.totals = {
        apply(on) {
            enabled = on;
            clearInterval(refreshTimer);
            if (!on) {
                removeBar();
                document
                    .querySelectorAll('.stut-day-total')
                    .forEach((el) => el.classList.remove('stut-day-total'));
                return;
            }
            refresh();
            refreshTimer = setInterval(refresh, 120000);
        },
        // Called on mutations/navigation to keep the bar + emphasis in sync.
        onDomChange() {
            if (!enabled) return;
            if (isTimePage()) {
                ensureBar();
                emphasiseDayTotals();
            } else {
                removeBar();
            }
        },
        refresh,
    };
})();
