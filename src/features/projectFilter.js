// P1 - client-side project filter for the Time list (experimental).
//
// solidtime only exposes filtering on the Reporting tab, not on Time/Timesheet.
// We add a dropdown and hide non-matching rows in place.
//
// No-flicker strategy for infinite scroll: while a project is selected we put
// html.stut-filtering on the root and hide every row/heading that is NOT marked
// .stut-match (see tweaks.css). Newly streamed-in rows therefore start hidden
// and only appear once the classifier tags them — the user never sees a flash of
// unfiltered rows. A rAF-throttled MutationObserver reclassifies immediately so
// matching rows appear within a frame.
//
// Reading a row's project relies on the project dropdown trigger (colour dot +
// name span, see TimeTrackerProjectTaskDropdown.vue). If solidtime restyles that
// trigger, update ROW_PROJECT_DOT below.
(function () {
    const STUT = (window.STUT = window.STUT || {});

    const CONTROL_ID = 'stut-project-filter';
    const NONE = '__none__';
    const ALL = '__all__';
    const ROW = '[data-testid="time_entry_row"]';
    const ROW_PROJECT_DOT = 'div.rounded-full[style*="background"]';

    let enabled = false;
    let selected = ALL;
    let projectNames = new Set();
    let observer = null;
    let rafPending = false;

    function rowProjectName(row) {
        const dot = row.querySelector(ROW_PROJECT_DOT);
        if (!dot || !dot.parentElement) return null;
        const span = dot.parentElement.querySelector('span');
        return span ? span.textContent.trim() : null;
    }

    function rowMatches(row) {
        const name = rowProjectName(row);
        if (selected === NONE) return !name || !projectNames.has(name);
        return name === selected;
    }

    function setFiltering(on) {
        document.documentElement.classList.toggle('stut-filtering', on);
    }

    // Mark matching rows/headings with .stut-match; CSS hides everything else.
    function classify() {
        if (!enabled || selected === ALL) return;
        const rows = document.querySelectorAll(ROW);
        let shown = 0;
        const headingVisible = new Map();
        rows.forEach((row) => {
            const ok = rowMatches(row);
            row.classList.toggle('stut-match', ok);
            if (ok) shown++;
            let el = row.previousElementSibling;
            while (el && el.matches(ROW)) el = el.previousElementSibling;
            if (el) {
                el.classList.add('stut-head');
                headingVisible.set(el, (headingVisible.get(el) || false) || ok);
            }
        });
        headingVisible.forEach((visible, heading) => {
            heading.classList.toggle('stut-match', visible);
        });
        const badge = document.querySelector('#' + CONTROL_ID + ' .stut-count');
        if (badge) badge.textContent = `${shown} shown`;
    }

    function scheduleClassify() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            classify();
        });
    }

    function startObserver() {
        if (observer) return;
        observer = new MutationObserver(() => {
            if (enabled && selected !== ALL) scheduleClassify();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    function stopObserver() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
    }

    function clearMarks() {
        setFiltering(false);
        document
            .querySelectorAll('.stut-match, .stut-head')
            .forEach((el) => el.classList.remove('stut-match', 'stut-head'));
    }

    function onSelect(value) {
        selected = value;
        if (selected === ALL) {
            clearMarks();
            const badge = document.querySelector('#' + CONTROL_ID + ' .stut-count');
            if (badge) badge.textContent = '';
        } else {
            setFiltering(true);
            classify();
        }
    }

    function buildControl() {
        if (document.getElementById(CONTROL_ID)) return;
        const bar = document.getElementById('stut-summary-bar');
        if (!bar) return; // summary bar hosts the control
        const wrap = document.createElement('div');
        wrap.id = CONTROL_ID;
        wrap.innerHTML = `<label>Project</label><select></select><span class="stut-count"></span>`;
        wrap.querySelector('select').addEventListener('change', (e) => onSelect(e.target.value));
        bar.appendChild(wrap);
        populate(wrap.querySelector('select'));
    }

    async function populate(select) {
        let projects = [];
        try {
            projects = await STUT.api.projects();
        } catch {
            /* ignore */
        }
        projectNames = new Set(projects.map((p) => p.name));
        const opts = [`<option value="${ALL}">All projects</option>`];
        projects
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .forEach((p) => {
                const archived = p.is_archived ? ' (archived)' : '';
                opts.push(
                    `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}${archived}</option>`
                );
            });
        opts.push(`<option value="${NONE}">No project</option>`);
        select.innerHTML = opts.join('');
        select.value = selected;
    }

    function escapeHtml(s) {
        return String(s).replace(
            /[&<>"']/g,
            (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
        );
    }

    STUT.projectFilter = {
        apply(on) {
            enabled = on;
            if (!on) {
                selected = ALL;
                stopObserver();
                clearMarks();
                const control = document.getElementById(CONTROL_ID);
                if (control) control.remove();
                return;
            }
            buildControl();
            startObserver();
            if (selected !== ALL) {
                setFiltering(true);
                classify();
            }
        },
        onDomChange() {
            if (!enabled) return;
            buildControl();
            if (selected !== ALL) classify();
        },
    };
})();
