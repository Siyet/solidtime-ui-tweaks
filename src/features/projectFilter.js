// P1 - client-side project filter for the Time list (experimental).
//
// solidtime only exposes filtering on the Reporting tab, not on Time/Timesheet.
// We add a dropdown and hide non-matching rows in place. This is best-effort:
// it reads each row's project from the project dropdown trigger (a colour dot +
// a name span, see TimeTrackerProjectTaskDropdown.vue). If solidtime restyles
// that trigger, update ROW_PROJECT_DOT below.
(function () {
    const STUT = (window.STUT = window.STUT || {});

    const CONTROL_ID = 'stut-project-filter';
    const NONE = '__none__';
    const ALL = '__all__';
    const ROW = '[data-testid="time_entry_row"]';
    // First inline-coloured round dot in a row belongs to the project trigger
    // (description comes before it, tags after).
    const ROW_PROJECT_DOT = 'div.rounded-full[style*="background"]';

    let enabled = false;
    let selected = ALL;
    let projectNames = new Set();

    function rowProjectName(row) {
        const dot = row.querySelector(ROW_PROJECT_DOT);
        if (!dot || !dot.parentElement) return null;
        const span = dot.parentElement.querySelector('span');
        return span ? span.textContent.trim() : null;
    }

    function rowMatches(row) {
        if (selected === ALL) return true;
        const name = rowProjectName(row);
        if (selected === NONE) {
            // "No project" rows show a placeholder that is not a real project name.
            return !name || !projectNames.has(name);
        }
        return name === selected;
    }

    function applyFilter() {
        if (!enabled) return;
        const rows = document.querySelectorAll(ROW);
        let shown = 0;
        rows.forEach((row) => {
            const ok = rowMatches(row);
            row.classList.toggle('stut-filtered-out', !ok);
            if (ok) shown++;
        });
        hideEmptyHeadings();
        const badge = document.querySelector('#' + CONTROL_ID + ' .stut-count');
        if (badge) badge.textContent = selected === ALL ? '' : `${shown} shown`;
    }

    // A day heading whose entire run of rows is filtered out should hide too.
    function hideEmptyHeadings() {
        const rows = Array.from(document.querySelectorAll(ROW));
        const headings = new Map(); // heading -> anyVisible
        rows.forEach((row) => {
            let el = row.previousElementSibling;
            while (el && el.matches(ROW)) el = el.previousElementSibling;
            if (!el) return;
            const visible = !row.classList.contains('stut-filtered-out');
            headings.set(el, headings.get(el) || visible);
        });
        headings.forEach((anyVisible, heading) => {
            heading.classList.toggle('stut-filtered-out', !anyVisible);
        });
    }

    function buildControl() {
        if (document.getElementById(CONTROL_ID)) return;
        const bar = document.getElementById('stut-summary-bar');
        const anchor = bar || null;
        if (!anchor) return; // summary bar hosts the control; nothing to do yet

        const wrap = document.createElement('div');
        wrap.id = CONTROL_ID;
        wrap.innerHTML = `
            <label>Project</label>
            <select></select>
            <span class="stut-count"></span>`;
        const select = wrap.querySelector('select');
        select.addEventListener('change', () => {
            selected = select.value;
            applyFilter();
        });
        bar.appendChild(wrap);
        populate(select);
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

    function clearAll() {
        document
            .querySelectorAll('.stut-filtered-out')
            .forEach((el) => el.classList.remove('stut-filtered-out'));
        const control = document.getElementById(CONTROL_ID);
        if (control) control.remove();
    }

    STUT.projectFilter = {
        apply(on) {
            enabled = on;
            if (!on) {
                selected = ALL;
                clearAll();
                return;
            }
            buildControl();
            applyFilter();
        },
        onDomChange() {
            if (!enabled) return;
            buildControl();
            applyFilter();
        },
    };
})();
