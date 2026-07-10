// Thin client for solidtime's own REST API, reused from inside the logged-in
// tab. Auth strategy, in order:
//   1. the existing browser session (cookies + Sanctum XSRF header)
//   2. a personal API token the user optionally pastes in the options page
// Everything degrades gracefully: if we can't resolve context or auth, callers
// get null and simply render nothing.
(function () {
    const STUT = (window.STUT = window.STUT || {});

    function readCookie(name) {
        const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : null;
    }

    // Inertia serialises the current page's props into <div id="app" data-page>.
    // We dig through it for the current organization + user without depending on
    // an exact prop path.
    function getInertiaProps() {
        const el = document.getElementById('app');
        if (!el || !el.dataset.page) return null;
        try {
            return JSON.parse(el.dataset.page);
        } catch {
            return null;
        }
    }

    function deepFindOrganizationId(props) {
        if (!props) return null;
        const seen = new Set();
        const stack = [props];
        while (stack.length) {
            const node = stack.pop();
            if (!node || typeof node !== 'object' || seen.has(node)) continue;
            seen.add(node);
            // Common shapes: { current_organization_id }, { organization: { id } }
            if (typeof node.current_organization_id === 'string')
                return node.current_organization_id;
            if (node.organization && typeof node.organization.id === 'string')
                return node.organization.id;
            for (const key of Object.keys(node)) stack.push(node[key]);
        }
        return null;
    }

    let cachedContext;

    const api = {
        base() {
            return location.origin + '/api/v1';
        },

        async fetch(path, opts = {}) {
            const headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
            const xsrf = readCookie('XSRF-TOKEN');
            if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;

            let res = await fetch(this.base() + path, {
                credentials: 'include',
                ...opts,
                headers,
            });

            if (res.status === 401 || res.status === 419) {
                const token = await STUT.settings.getToken();
                if (token) {
                    res = await fetch(this.base() + path, {
                        ...opts,
                        headers: Object.assign({}, headers, { Authorization: 'Bearer ' + token }),
                    });
                }
            }
            if (!res.ok) throw new Error('solidtime api ' + res.status + ' for ' + path);
            return res.json();
        },

        // { orgId, userId, memberId } for the active organization, cached.
        async context() {
            if (cachedContext !== undefined) return cachedContext;
            try {
                let orgId = deepFindOrganizationId(getInertiaProps());
                const me = await this.fetch('/users/me/memberships');
                const memberships = me.data || [];
                let membership =
                    memberships.find((m) => m.organization && m.organization.id === orgId) ||
                    memberships[0];
                if (membership) {
                    cachedContext = {
                        orgId: membership.organization.id,
                        userId: membership.user_id,
                        memberId: membership.id,
                        currency: membership.organization.currency,
                    };
                } else {
                    cachedContext = null;
                }
            } catch {
                cachedContext = null;
            }
            return cachedContext;
        },

        // All projects for the active org (id -> {id,name,color,is_archived}).
        async projects() {
            const ctx = await this.context();
            if (!ctx) return [];
            const out = [];
            for (const archived of [false, true]) {
                try {
                    const page = await this.fetch(
                        `/organizations/${ctx.orgId}/projects?archived=${archived}`
                    );
                    out.push(...(page.data || []));
                } catch {
                    /* ignore */
                }
            }
            return out;
        },

        // Sum of entry durations (seconds) for the current member within
        // [start, end). Both are ISO8601 UTC strings.
        async durationBetween(startIso, endIso) {
            const ctx = await this.context();
            if (!ctx) return null;
            // solidtime rejects fractional seconds on these filters.
            const strip = (s) => String(s).replace(/\.\d{3}Z$/, 'Z');
            let total = 0;
            let byProject = {};
            const q = new URLSearchParams({
                member_id: ctx.memberId,
                start: strip(startIso),
                end: strip(endIso),
                limit: '500',
            });
            const page = await this.fetch(`/organizations/${ctx.orgId}/time-entries?${q}`);
            for (const e of page.data || []) {
                const dur = e.duration || 0;
                total += dur;
                const key = e.project_id || '__none__';
                byProject[key] = (byProject[key] || 0) + dur;
            }
            return { total, byProject };
        },
    };

    STUT.api = api;
})();
