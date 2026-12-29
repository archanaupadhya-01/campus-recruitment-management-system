'use strict';

window.ccAppendPlacementDetail = function appendPlacementDetail(list, label, value) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value === null || value === undefined || value === ''
        ? 'Not provided'
        : String(value);
    row.append(term, description);
    list.append(row);
};

(function initDashboardShell() {
    const pageShell = document.querySelector('#page-shell');
    const authView = document.querySelector('#auth-view');
    const adminView = document.querySelector('#admin-view');
    const companyView = document.querySelector('#company-view');
    const profileView = document.querySelector('#profile-view');
    const studentPlacementView = document.querySelector('#student-placement-view');

    if (!pageShell || !authView) return;

    const sidebar = document.createElement('aside');
    sidebar.id = 'cc-dashboard-sidebar';
    sidebar.className = 'cc-sidebar';
    sidebar.hidden = true;
    document.body.prepend(sidebar);

    const backdrop = document.createElement('div');
    backdrop.id = 'cc-sidebar-backdrop';
    backdrop.className = 'cc-sidebar-backdrop';
    document.body.prepend(backdrop);

    const ICON_PATHS = {
        overview: ['M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-6H3v6Zm10-18v6h8V3h-8Z'],
        profile: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4 21a8 8 0 0 1 16 0'],
        opportunities: ['M3 7h18v13H3V7Z', 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
        applications: ['M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2', 'M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9V5Z', 'M9 12h6', 'M9 16h4'],
        interviews: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'],
        announcements: ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
        approvals: ['M9 12l2 2 4-4', 'M12 3l8 3v5c0 5.2-3.4 8.4-8 10-4.6-1.6-8-4.8-8-10V6l8-3Z'],
        companies: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 10h.01', 'M15 10h.01', 'M9 14h.01', 'M15 14h.01'],
        logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9']
    };

    function createSvgIcon(iconName) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        for (const d of (ICON_PATHS[iconName] || ICON_PATHS.overview)) {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', d);
            svg.append(path);
        }
        return svg;
    }

    const STUDENT_SECTIONS = {
        profile: '#student-section-profile',
        overview: '#student-section-overview',
        opportunities: '#student-section-opportunities',
        applications: '#student-section-applications',
        interviews: '#student-section-interviews',
        announcements: '#student-section-announcements'
    };

    let activeStudentSection = 'overview';

    function switchStudentSection(sectionKey) {
        if (!Object.hasOwn(STUDENT_SECTIONS, sectionKey)) return;
        activeStudentSection = sectionKey;

        for (const [key, selector] of Object.entries(STUDENT_SECTIONS)) {
            const el = document.querySelector(selector);
            if (el) {
                el.hidden = key !== sectionKey;
            }
        }

        if (currentRole === 'student') {
            sidebar.querySelectorAll('.cc-nav-link[data-student-section]').forEach((btn) => {
                const isMatch = btn.dataset.studentSection === sectionKey;
                btn.classList.toggle('is-active', isMatch);
                btn.setAttribute('aria-current', isMatch ? 'page' : 'false');
            });
        }

        const headerCaption = document.querySelector('#header-caption');
        if (headerCaption && currentRole === 'student') {
            const labels = {
                profile: 'STUDENT · PROFILE',
                overview: 'STUDENT · OVERVIEW',
                opportunities: 'STUDENT · OPPORTUNITIES',
                applications: 'STUDENT · MY APPLICATIONS',
                interviews: 'STUDENT · INTERVIEWS',
                announcements: 'STUDENT · ANNOUNCEMENTS'
            };
            headerCaption.textContent = labels[sectionKey] || 'STUDENT PORTAL';
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.ccStudentNav = {
        go: switchStudentSection,
        getCurrent: () => activeStudentSection
    };

    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-student-nav]');
        if (!trigger) return;
        const targetSection = trigger.dataset.studentNav;
        if (targetSection) {
            switchStudentSection(targetSection);
        }
    });

    const NAV_CONFIG = {
        admin: {
            roleLabel: 'Administrator',
            logoutSelector: '#admin-logout-button',
            items: [
                { label: 'Overview', target: '#admin-analytics-title', icon: 'overview' },
                { label: 'Drive Approvals', target: '#admin-drive-approvals-title', icon: 'approvals' },
                { label: 'Companies', target: '#create-company-account-title', icon: 'companies' },
                { label: 'Placement Drives', target: '#placement-drives-title', icon: 'opportunities' },
                { label: 'Applications', target: '#recent-applications-title', icon: 'applications' },
                { label: 'Interviews', target: '#upcoming-interviews-title', icon: 'interviews' },
                { label: 'Announcements', target: '#admin-announcements-title', icon: 'announcements' }
            ]
        },
        company: {
            roleLabel: 'Company Portal',
            logoutSelector: '#company-logout-button',
            items: [
                { label: 'Company Profile', target: '#company-title', icon: 'companies' },
                { label: 'Placement Drives', target: '#company-placement-drives-title', icon: 'opportunities' },
                { label: 'Interviews', target: '#company-interviews-title', icon: 'interviews' },
                { label: 'Applications', target: '#company-applications-title', icon: 'applications' }
            ]
        },
        student: {
            roleLabel: 'Student Portal',
            logoutSelector: '#logout-button',
            items: [
                { label: 'Profile', section: 'profile', icon: 'profile' },
                { label: 'Overview', section: 'overview', icon: 'overview' },
                { label: 'Opportunities', section: 'opportunities', icon: 'opportunities' },
                { label: 'My Applications', section: 'applications', icon: 'applications' },
                { label: 'Interviews', section: 'interviews', icon: 'interviews' },
                { label: 'Announcements', section: 'announcements', icon: 'announcements' }
            ]
        }
    };

    let currentRole = null;

    function closeMobileDrawer() {
        sidebar.classList.remove('is-open');
        backdrop.classList.remove('is-open');
    }

    backdrop.addEventListener('click', closeMobileDrawer);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileDrawer();
    });

    function renderSidebar(role) {
        if (currentRole === role && !sidebar.hidden) return;
        currentRole = role;
        const config = NAV_CONFIG[role];
        if (!config) return;

        sidebar.replaceChildren();

        const brand = document.createElement('a');
        brand.className = 'cc-sidebar-brand';
        brand.href = '#';
        brand.addEventListener('click', (e) => {
            e.preventDefault();
            if (role === 'student') {
                switchStudentSection('overview');
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
        const mark = document.createElement('span');
        mark.className = 'cc-sidebar-brand-mark';
        mark.textContent = 'C';
        const name = document.createElement('span');
        name.textContent = 'CampusConnect';
        brand.append(mark, name);

        const roleLabel = document.createElement('div');
        roleLabel.className = 'cc-sidebar-role';
        roleLabel.textContent = config.roleLabel;

        const nav = document.createElement('nav');
        nav.className = 'cc-sidebar-nav';
        nav.setAttribute('aria-label', `${config.roleLabel} navigation`);

        config.items.forEach((item, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isDefaultActive = role === 'student'
                ? item.section === activeStudentSection
                : idx === 0;
            btn.className = `cc-nav-link${isDefaultActive ? ' is-active' : ''}`;
            if (item.section) {
                btn.dataset.studentSection = item.section;
            }
            btn.append(createSvgIcon(item.icon));
            const labelSpan = document.createElement('span');
            labelSpan.textContent = item.label;
            btn.append(labelSpan);

            btn.addEventListener('click', () => {
                if (role === 'student' && item.section) {
                    switchStudentSection(item.section);
                } else {
                    nav.querySelectorAll('.cc-nav-link').forEach((el) => el.classList.remove('is-active'));
                    btn.classList.add('is-active');
                    const target = document.querySelector(item.target);
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
                closeMobileDrawer();
            });
            nav.append(btn);
        });

        const footer = document.createElement('div');
        footer.className = 'cc-sidebar-footer';
        const logoutBtn = document.createElement('button');
        logoutBtn.type = 'button';
        logoutBtn.className = 'cc-nav-link cc-nav-logout';
        logoutBtn.append(createSvgIcon('logout'));
        const logoutLabel = document.createElement('span');
        logoutLabel.textContent = 'Sign out';
        logoutBtn.append(logoutLabel);
        logoutBtn.addEventListener('click', () => {
            closeMobileDrawer();
            const originalLogout = document.querySelector(config.logoutSelector);
            if (originalLogout) originalLogout.click();
        });
        footer.append(logoutBtn);

        sidebar.append(brand, roleLabel, nav, footer);
        sidebar.hidden = false;

        if (role === 'student') {
            switchStudentSection(activeStudentSection);
        }
    }

    function syncDashboardState() {
        const isAdmin = adminView && !adminView.hidden;
        const isCompany = companyView && !companyView.hidden;
        const isStudent = (profileView && !profileView.hidden) || (studentPlacementView && !studentPlacementView.hidden);
        const isDashboard = isAdmin || isCompany || isStudent;

        pageShell.classList.toggle('is-dashboard', isDashboard);
        document.body.classList.toggle('is-dashboard-active', isDashboard);

        if (isAdmin) {
            renderSidebar('admin');
        } else if (isCompany) {
            renderSidebar('company');
        } else if (isStudent) {
            renderSidebar('student');
        } else {
            currentRole = null;
            activeStudentSection = 'overview';
            sidebar.hidden = true;
            closeMobileDrawer();
        }
    }

    const observer = new MutationObserver(syncDashboardState);
    for (const el of [authView, adminView, companyView, profileView, studentPlacementView]) {
        if (el) {
            observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });
        }
    }
    syncDashboardState();
})();


/* === Dynamic Department Dropdown & Forgot Password === */
(function initDepartmentAndForgotPassword() {
    const deptSelect = document.querySelector('#profile-department-select');
    const forgotBtn = document.querySelector('#forgot-password-link');
    window.ccDepartmentsMap = new Map();

    async function loadDepartments() {
        if (!deptSelect) return;
        const previousValue = deptSelect.value;
        try {
            const response = await window.campusApiFetch('/api/departments');
            const payload = await response.json();
            if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
                throw new Error('Unable to load departments');
            }

            window.ccDepartmentsMap = new Map(
                payload.data.map((dept) => [String(dept.id), dept.name])
            );

            const frag = document.createDocumentFragment();
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = payload.data.length > 0
                ? 'Select your department'
                : 'No departments available';
            frag.append(emptyOpt);

            for (const dept of payload.data) {
                const opt = document.createElement('option');
                opt.value = String(dept.id);
                opt.textContent = dept.name;
                frag.append(opt);
            }

            deptSelect.replaceChildren(frag);
            if (previousValue && [...deptSelect.options].some((o) => o.value === previousValue)) {
                deptSelect.value = previousValue;
            }
            window.dispatchEvent(new CustomEvent('cc:departments-loaded'));
        } catch {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = 'Unable to load departments';
            deptSelect.replaceChildren(opt);
        }
    }

    if (deptSelect) {
        loadDepartments();
    }

    if (forgotBtn) {
        forgotBtn.addEventListener('click', () => {
            const emailInput = document.querySelector('#login-email');
            const enteredEmail = emailInput ? emailInput.value.trim() : '';
            const statusEl = document.querySelector('#status-message');
            const emailNote = enteredEmail ? ` for ${enteredEmail}` : '';
            const message =
                `Password reset${emailNote}: Automated email/OTP delivery is not configured on this server. ` +
                'Please contact your Campus Placement Administrator with your registered university email to reset your password.';
            if (statusEl) {
                statusEl.textContent = message;
                statusEl.className = 'status-message is-info';
            } else {
                window.alert(message);
            }
        });
    }
})();


/* === Show/Hide Password Toggles === */
(function initPasswordToggles() {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    for (const input of passwordInputs) {
        if (input.parentElement && input.parentElement.classList.contains('cc-password-wrap')) {
            continue;
        }
        const wrap = document.createElement('div');
        wrap.className = 'cc-password-wrap';
        input.parentNode.insertBefore(wrap, input);
        wrap.append(input);

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'cc-password-toggle';
        toggle.textContent = 'Show';
        toggle.setAttribute('aria-label', 'Show password');
        toggle.addEventListener('click', () => {
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            toggle.textContent = isHidden ? 'Hide' : 'Show';
            toggle.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
        wrap.append(toggle);
    }
})();


/* === Light / Dark Mode Toggle & Mobile Menu Button === */
(function initHeaderControls() {
    const header = document.querySelector('.site-header');
    const headerRight = document.querySelector('.site-header-right') || header;
    const sidebar = document.querySelector('#cc-dashboard-sidebar');
    const backdrop = document.querySelector('#cc-sidebar-backdrop');

    if (header && sidebar && !document.querySelector('#cc-mobile-menu-btn')) {
        const menuBtn = document.createElement('button');
        menuBtn.id = 'cc-mobile-menu-btn';
        menuBtn.type = 'button';
        menuBtn.className = 'cc-theme-toggle cc-mobile-only';
        menuBtn.textContent = '☰ Menu';
        menuBtn.setAttribute('aria-label', 'Toggle navigation menu');
        menuBtn.addEventListener('click', () => {
            const willOpen = !sidebar.classList.contains('is-open');
            sidebar.classList.toggle('is-open', willOpen);
            if (backdrop) backdrop.classList.toggle('is-open', willOpen);
        });
        header.insertBefore(menuBtn, header.firstChild);
    }

    if (headerRight && !document.querySelector('#cc-theme-toggle')) {
        const saved = localStorage.getItem('cc-theme');
        if (saved === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        }

        const btn = document.createElement('button');
        btn.id = 'cc-theme-toggle';
        btn.type = 'button';
        btn.className = 'cc-theme-toggle';
        btn.setAttribute('aria-label', 'Toggle color theme');

        function syncLabel() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            btn.textContent = isDark ? '☀ Light' : '☾ Dark';
        }

        syncLabel();
        btn.addEventListener('click', () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('cc-theme', 'light');
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('cc-theme', 'dark');
            }
            syncLabel();
        });

        headerRight.append(btn);
    }
})();


/* === Password Strength Indicator === */
(function initPasswordStrength() {
    const regPassword = document.querySelector('#register-panel input[name="password"]');
    if (!regPassword) return;

    const wrap = document.createElement('div');
    wrap.className = 'cc-strength-wrap';
    wrap.innerHTML = `
        <div class="cc-strength-bar"><div class="cc-strength-fill"></div></div>
        <span class="cc-strength-label">Enter a password (12+ characters recommended)</span>
    `;
    const field = regPassword.closest('.field');
    if (field) {
        field.append(wrap);
    }

    const fill = wrap.querySelector('.cc-strength-fill');
    const label = wrap.querySelector('.cc-strength-label');

    regPassword.addEventListener('input', () => {
        const val = regPassword.value;
        let score = 0;
        if (val.length >= 8) score++;
        if (val.length >= 12) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/[0-9]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        const levels = [
            { width: '0%', color: 'transparent', text: 'Enter a password (12+ characters recommended)' },
            { width: '25%', color: 'var(--cc-danger)', text: 'Weak — add length and mixed characters' },
            { width: '50%', color: 'var(--cc-warning)', text: 'Fair — try adding numbers or symbols' },
            { width: '75%', color: 'var(--cc-accent)', text: 'Good — strong password' },
            { width: '100%', color: 'var(--cc-success)', text: 'Strong — excellent password security' }
        ];
        const idx = val.length === 0 ? 0 : Math.min(4, Math.max(1, score - 1));
        fill.style.width = levels[idx].width;
        fill.style.backgroundColor = levels[idx].color;
        label.textContent = levels[idx].text;
    });
})();


/* === Admin CSV Export Button === */
(function initAdminCsvExport() {
    const analyticsRefresh = document.querySelector('#admin-analytics-refresh');
    if (analyticsRefresh && analyticsRefresh.parentElement && !document.querySelector('#cc-export-csv-btn')) {
        const exportBtn = document.createElement('button');
        exportBtn.id = 'cc-export-csv-btn';
        exportBtn.type = 'button';
        exportBtn.className = 'secondary-button';
        exportBtn.textContent = 'Export CSV';
        exportBtn.addEventListener('click', () => {
            const table = document.querySelector('#recent-applications-table table');
            if (!table) {
                window.alert('No applications data available to export yet.');
                return;
            }
            const rows = [...table.querySelectorAll('tr')].map((tr) =>
                [...tr.querySelectorAll('th, td')]
                    .map((cell) => `"${cell.textContent.trim().replace(/"/g, '""')}"`)
                    .join(',')
            );
            const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `campus-applications-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        });
        analyticsRefresh.parentElement.insertBefore(exportBtn, analyticsRefresh.nextSibling);
    }
})();


/* === Company Interview Scheduling Modal & Button === */
(function initInterviewScheduler() {
    const section = document.querySelector('#company-interviews-section');
    if (!section || document.querySelector('#cc-open-schedule-modal')) return;

    const heading = section.querySelector('.student-section-heading');
    if (heading) {
        heading.style.display = 'flex';
        heading.style.flexWrap = 'wrap';
        heading.style.alignItems = 'center';
        heading.style.justifyContent = 'space-between';
        heading.style.gap = '12px';
        heading.style.marginBottom = '14px';
        const btn = document.createElement('button');
        btn.id = 'cc-open-schedule-modal';
        btn.type = 'button';
        btn.className = 'primary-button';
        btn.textContent = '+ Schedule Interview';
        btn.addEventListener('click', openModal);
        heading.append(btn);
    }

    const overlay = document.createElement('div');
    overlay.id = 'cc-schedule-modal';
    overlay.className = 'cc-modal-overlay';
    overlay.hidden = true;
    overlay.innerHTML = `
        <div class="cc-modal-card" role="dialog" aria-modal="true" aria-labelledby="cc-schedule-modal-title">
            <div class="cc-modal-head">
                <div>
                    <p class="eyebrow">INTERVIEW SCHEDULING</p>
                    <h3 id="cc-schedule-modal-title">Schedule an Interview</h3>
                </div>
                <button type="button" class="cc-modal-close" id="cc-close-schedule-modal" aria-label="Close">×</button>
            </div>
            <form id="cc-schedule-form" class="form-panel">
                <label class="field">
                    <span>Applicant & Job Role</span>
                    <select name="applicationId" id="cc-sched-app" required>
                        <option value="">Loading applications…</option>
                    </select>
                </label>
                <div class="field-row">
                    <label class="field">
                        <span>Round Number</span>
                        <input name="roundNumber" type="number" min="1" max="20" value="1" required>
                    </label>
                    <label class="field">
                        <span>Interview Mode</span>
                        <select name="interviewMode" id="cc-sched-mode" required>
                            <option value="online">Online</option>
                            <option value="in_person">In-Person / Offline</option>
                        </select>
                    </label>
                </div>
                <label class="field">
                    <span>Date & Start Time</span>
                    <input name="scheduledAt" id="cc-sched-date" type="datetime-local" required>
                </label>
                <label class="field" id="cc-sched-link-wrap">
                    <span>Meeting Link (Online)</span>
                    <input name="meetingLink" type="url" placeholder="https://meet.example.com/interview-room">
                </label>
                <label class="field" id="cc-sched-loc-wrap" hidden>
                    <span>Venue / Location (Offline)</span>
                    <input name="location" type="text" maxlength="255" placeholder="e.g. Placement Cell, Seminar Hall B">
                </label>
                <label class="field">
                    <span>Additional Instructions</span>
                    <textarea name="notes" rows="2" maxlength="1000" placeholder="Share round format or preparation tips…"></textarea>
                </label>
                <p id="cc-sched-error" class="form-note" style="color:var(--cc-danger);" hidden></p>
                <div class="company-form-actions" style="display:flex; gap:10px;">
                    <button type="submit" class="primary-button" id="cc-sched-submit">Schedule Interview</button>
                    <button type="button" class="secondary-button" id="cc-sched-cancel">Cancel</button>
                </div>
            </form>
        </div>
    `;
    document.body.append(overlay);

    const modeSelect = overlay.querySelector('#cc-sched-mode');
    const linkWrap = overlay.querySelector('#cc-sched-link-wrap');
    const locWrap = overlay.querySelector('#cc-sched-loc-wrap');
    const form = overlay.querySelector('#cc-schedule-form');
    const errEl = overlay.querySelector('#cc-sched-error');
    const appSelect = overlay.querySelector('#cc-sched-app');

    modeSelect.addEventListener('change', () => {
        const isOnline = modeSelect.value === 'online';
        linkWrap.hidden = !isOnline;
        locWrap.hidden = isOnline;
    });

    function closeModal() {
        overlay.hidden = true;
        errEl.hidden = true;
        errEl.textContent = '';
    }

    overlay.querySelector('#cc-close-schedule-modal').addEventListener('click', closeModal);
    overlay.querySelector('#cc-sched-cancel').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    async function openModal() {
        errEl.hidden = true;
        overlay.hidden = false;
        const now = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        overlay.querySelector('#cc-sched-date').min = `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}T${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
        overlay.querySelector('#cc-sched-date').value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T10:00`;

        try {
            const res = await window.campusApiFetch('/api/companies/me/applications');
            const payload = await res.json();
            if (!res.ok || !payload.success) throw new Error(payload.message || 'Unable to load applications');
            const apps = payload.data || [];
            if (apps.length === 0) {
                appSelect.innerHTML = '<option value="">No applications found yet</option>';
                return;
            }
            appSelect.replaceChildren(...apps.map((a) => {
                const opt = document.createElement('option');
                opt.value = String(a.id);
                const name = a.studentName || `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Student';
                const role = a.jobRole || a.jobTitle || 'Role';
                opt.textContent = `${name} — ${role} (${a.status})`;
                return opt;
            }));
        } catch (err) {
            appSelect.innerHTML = `<option value="">${err.message}</option>`;
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.hidden = true;
        const submitBtn = overlay.querySelector('#cc-sched-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Scheduling…';

        try {
            const csrfRes = await window.campusApiFetch('/api/auth/csrf');
            const csrfData = await csrfRes.json();
            const csrfToken = csrfData?.csrfToken || csrfData?.data?.csrfToken || '';

            const fd = new FormData(form);
            const body = {
                applicationId: fd.get('applicationId'),
                roundNumber: Number(fd.get('roundNumber')),
                interviewMode: fd.get('interviewMode'),
                scheduledAt: fd.get('scheduledAt'),
                meetingLink: fd.get('meetingLink') || null,
                location: fd.get('location') || null,
                notes: fd.get('notes') || null
            };

            const res = await window.campusApiFetch('/api/companies/me/interviews', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': csrfToken
                },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.message || 'Could not schedule interview');
            }
            closeModal();
            form.reset();
            const statusEl = document.querySelector('#status-message');
            if (statusEl) {
                statusEl.textContent = 'Interview scheduled successfully! Refresh to view updated schedule.';
                statusEl.className = 'status-message is-success';
            }
            window.location.reload();
        } catch (err) {
            errEl.textContent = err.message;
            errEl.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Schedule Interview';
        }
    });
})();


/* === Live Chart.js Admin Analytics Command Center === */
(function initAdminCommandCenter() {
    const adminView = document.querySelector('#admin-view');
    const overviewContainer = document.querySelector('#admin-overview-cards');
    if (!adminView || !overviewContainer) return;

    let charts = {};

    function ensureChartCanvas(containerId, canvasId, heightPx) {
        const container = document.querySelector(containerId);
        if (!container) return null;
        let canvas = container.querySelector(`#${canvasId}`);
        if (!canvas) {
            const wrap = document.createElement('div');
            wrap.style.cssText = `position:relative; width:100%; height:${heightPx}px;`;
            canvas = document.createElement('canvas');
            canvas.id = canvasId;
            wrap.append(canvas);
            container.replaceChildren(wrap);
        }
        return canvas;
    }

    function destroyChart(key) {
        if (charts[key]) {
            charts[key].destroy();
            delete charts[key];
        }
    }

    async function renderCommandCenterCharts() {
        if (adminView.hidden || typeof Chart === 'undefined') return;
        try {
            const res = await window.campusApiFetch('/api/admin/analytics');
            if (!res.ok) return;
            const payload = await res.json();
            const data = payload?.data;
            if (!data) return;

            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const textColor = isDark ? '#CBD5E1' : '#64748B';
            const gridColor = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(226, 232, 240, 0.9)';
            const tooltip = {
                backgroundColor: '#14213D',
                titleColor: '#F8FAFC',
                bodyColor: '#F8FAFC',
                borderColor: isDark ? '#375385' : '#1E3358',
                borderWidth: 1
            };

            const deptCanvas = ensureChartCanvas('#department-statistics-chart', 'cc-dept-bar-chart', 270);
            if (deptCanvas && Array.isArray(data.departmentStatistics)) {
                destroyChart('dept');
                const labels = data.departmentStatistics.map((d) => d.departmentName || d.name || `Dept ${d.departmentId}`);
                const total = data.departmentStatistics.map((d) => Number(d.totalStudents || 0));
                const placed = data.departmentStatistics.map((d) => Number(d.selectedStudents || d.placedStudents || 0));
                charts.dept = new Chart(deptCanvas, {
                    type: 'bar',
                    data: {
                        labels,
                        datasets: [
                            { label: 'Total Students', data: total, backgroundColor: 'rgba(20, 33, 61, 0.22)', borderColor: '#14213D', borderWidth: 1, borderRadius: 4 },
                            { label: 'Placed / Selected', data: placed, backgroundColor: '#2563EB', borderRadius: 4 }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'top', labels: { color: textColor } }, tooltip },
                        scales: {
                            x: { ticks: { color: textColor }, grid: { display: false } },
                            y: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } }
                        }
                    }
                });
            }

            const statusCanvas = ensureChartCanvas('#application-status-chart', 'cc-status-doughnut-chart', 270);
            if (statusCanvas && data.applicationStatuses) {
                destroyChart('status');
                const entries = Object.entries(data.applicationStatuses);
                const labels = entries.map(([k]) => k.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()));
                const values = entries.map(([, v]) => Number(v || 0));
                charts.status = new Chart(statusCanvas, {
                    type: 'doughnut',
                    data: {
                        labels,
                        datasets: [{
                            data: values,
                            backgroundColor: entries.map(([status]) => ({
                                submitted: '#2563EB',
                                under_review: '#D97706',
                                shortlisted: '#0D9488',
                                interview: '#7C3AED',
                                selected: '#059669',
                                rejected: '#DC2626',
                                withdrawn: '#64748B'
                            }[status] || (isDark ? '#94A3B8' : '#64748B'))),
                            borderWidth: 2,
                            borderColor: isDark ? '#14213D' : '#FFFFFF'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '62%',
                        plugins: { legend: { position: 'right', labels: { color: textColor, boxWidth: 12 } }, tooltip }
                    }
                });
            }

            const compCanvas = ensureChartCanvas('#company-statistics-chart', 'cc-company-bar-chart', 270);
            if (compCanvas && Array.isArray(data.companyStatistics)) {
                destroyChart('company');
                const labels = data.companyStatistics.map((c) => c.companyName || c.name || 'Company');
                const applicants = data.companyStatistics.map((c) => Number(c.totalApplicants || c.applicants || c.applicantCount || 0));
                const selected = data.companyStatistics.map((c) => Number(c.selectedStudents || c.selected || 0));
                charts.company = new Chart(compCanvas, {
                    type: 'bar',
                    data: {
                        labels,
                        datasets: [
                            { label: 'Applicants', data: applicants, backgroundColor: '#2563EB', borderRadius: 4 },
                            { label: 'Selected', data: selected, backgroundColor: '#059669', borderRadius: 4 }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'top', labels: { color: textColor } }, tooltip },
                        scales: {
                            x: { ticks: { color: textColor }, grid: { display: false } },
                            y: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } }
                        }
                    }
                });
            }
        } catch (err) {
            console.warn('Command center chart render skipped:', err.message);
        }
    }

    const observer = new MutationObserver(() => {
        if (!adminView.hidden) {
            setTimeout(renderCommandCenterCharts, 450);
        }
    });
    observer.observe(adminView, { attributes: true, attributeFilter: ['hidden'] });

    const refreshBtn = document.querySelector('#admin-analytics-refresh');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => setTimeout(renderCommandCenterCharts, 550));
    }

    const themeBtn = document.querySelector('#cc-theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => setTimeout(renderCommandCenterCharts, 150));
    }
})();


/* === Admin & Company Header Dates + Avatar Sync === */
(function initHeaderMeta() {
    const formatted = new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
    const adminDateEl = document.querySelector('#cc-admin-date');
    if (adminDateEl) adminDateEl.textContent = formatted;
    const companyDateEl = document.querySelector('#cc-company-date');
    if (companyDateEl) companyDateEl.textContent = formatted;

    const nameEl = document.querySelector('#company-detail-name');
    const avatarEl = document.querySelector('#cc-company-avatar');
    function syncAvatar() {
        if (!nameEl || !avatarEl) return;
        const text = (nameEl.textContent || '').trim();
        if (!text) return;
        const words = text.split(/\s+/).filter(Boolean);
        avatarEl.textContent = words.length >= 2
            ? (words[0][0] + words[1][0]).toUpperCase()
            : text.slice(0, 2).toUpperCase();
    }
    if (nameEl) {
        new MutationObserver(syncAvatar).observe(nameEl, { childList: true, characterData: true, subtree: true });
        syncAvatar();
    }
})();


/* === Admin Drive Approvals Management UI === */
(function initAdminDriveApprovals() {
    const adminView = document.querySelector('#admin-view');
    const container = document.querySelector('#cc-pending-drives-container');
    const badge = document.querySelector('#cc-pending-count-badge');
    const refreshBtn = document.querySelector('#cc-refresh-pending-btn');
    if (!adminView || !container) return;

    let currentItems = [];

    const modal = document.createElement('div');
    modal.id = 'cc-approval-modal';
    modal.className = 'cc-modal-overlay';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="cc-modal-card" role="dialog" aria-modal="true" aria-labelledby="cc-approval-modal-title">
            <div class="cc-modal-head">
                <div>
                    <p class="eyebrow" id="cc-approval-modal-eyebrow">DRIVE REVIEW</p>
                    <h3 id="cc-approval-modal-title">Review Submission</h3>
                </div>
                <button type="button" class="cc-modal-close" id="cc-approval-close" aria-label="Close">×</button>
            </div>
            <div id="cc-approval-modal-body"></div>
        </div>
    `;
    document.body.append(modal);

    const closeModal = () => { modal.hidden = true; };
    modal.querySelector('#cc-approval-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    async function getCsrf() {
        const res = await window.campusApiFetch('/api/auth/csrf');
        const data = await res.json();
        return data?.csrfToken || data?.data?.csrfToken || '';
    }

    function escapeHtml(val) {
        return String(val ?? '—').replace(/[&<>"']/g, (m) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[m]));
    }

    function showReviewModal(item) {
        modal.querySelector('#cc-approval-modal-eyebrow').textContent = 'DRIVE REVIEW';
        modal.querySelector('#cc-approval-modal-title').textContent = item.jobRole || item.title || 'Placement Drive';
        modal.querySelector('#cc-approval-modal-body').innerHTML = `
            <dl class="company-detail-list" style="grid-template-columns:repeat(2,minmax(0,1fr)); margin-bottom:16px;">
                <div><dt>Company</dt><dd>${escapeHtml(item.companyName)}</dd></div>
                <div><dt>Job Role</dt><dd>${escapeHtml(item.jobRole)}</dd></div>
                <div><dt>Package</dt><dd>${escapeHtml(item.salaryPackage || 'Not specified')}</dd></div>
                <div><dt>Min CGPA</dt><dd>${escapeHtml(item.minimumCgpa ?? '—')}</dd></div>
                <div><dt>Employment Type</dt><dd>${escapeHtml(item.employmentType || '—')}</dd></div>
                <div><dt>Deadline</dt><dd>${escapeHtml(item.applicationDeadline || '—')}</dd></div>
                <div class="company-description-row"><dt>Description</dt><dd>${escapeHtml(item.description || 'No description provided.')}</dd></div>
            </dl>
            <div class="company-form-actions" style="display:flex; gap:10px;">
                <button type="button" class="primary-button" id="cc-modal-approve-btn">Approve & Publish</button>
                <button type="button" class="danger-button" id="cc-modal-reject-btn">Reject</button>
                <button type="button" class="secondary-button" id="cc-modal-cancel-btn">Close</button>
            </div>
        `;
        modal.hidden = false;
        modal.querySelector('#cc-modal-cancel-btn').addEventListener('click', closeModal);
        modal.querySelector('#cc-modal-approve-btn').addEventListener('click', () => handleApprove(item));
        modal.querySelector('#cc-modal-reject-btn').addEventListener('click', () => showRejectModal(item));
    }

    function showRejectModal(item) {
        modal.querySelector('#cc-approval-modal-eyebrow').textContent = 'REJECT SUBMISSION';
        modal.querySelector('#cc-approval-modal-title').textContent = `Reject: ${item.jobRole || item.title}`;
        modal.querySelector('#cc-approval-modal-body').innerHTML = `
            <form id="cc-reject-form" class="form-panel" style="padding:0; border:none; box-shadow:none;">
                <label class="field">
                    <span>Rejection Reason</span>
                    <textarea name="reason" rows="3" maxlength="1000" required placeholder="Explain why this placement drive cannot be approved…"></textarea>
                </label>
                <p id="cc-reject-err" class="form-note" style="color:var(--cc-danger);" hidden></p>
                <div class="company-form-actions" style="display:flex; gap:10px;">
                    <button type="submit" class="danger-button" id="cc-reject-submit">Confirm Rejection</button>
                    <button type="button" class="secondary-button" id="cc-reject-cancel">Cancel</button>
                </div>
            </form>
        `;
        modal.hidden = false;
        modal.querySelector('#cc-reject-cancel').addEventListener('click', closeModal);
        modal.querySelector('#cc-reject-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = modal.querySelector('#cc-reject-err');
            const reason = e.target.reason.value.trim();
            if (!reason) {
                errEl.textContent = 'Please provide a rejection reason.';
                errEl.hidden = false;
                return;
            }
            const btn = modal.querySelector('#cc-reject-submit');
            btn.disabled = true;
            try {
                const csrf = await getCsrf();
                const res = await window.campusApiFetch(`/api/admin/placement-drives/${encodeURIComponent(item.id)}/reject`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
                    body: JSON.stringify({ reason })
                });
                const data = await res.json();
                if (!res.ok || !data.success) throw new Error(data.message || 'Rejection failed');
                closeModal();
                await loadPending();
            } catch (err) {
                errEl.textContent = err.message;
                errEl.hidden = false;
            } finally {
                btn.disabled = false;
            }
        });
    }

    async function handleApprove(item) {
        if (!window.confirm(`Approve "${item.jobRole || item.title}" from ${item.companyName}? It will be published and visible to eligible students.`)) {
            return;
        }
        try {
            const csrf = await getCsrf();
            const res = await window.campusApiFetch(`/api/admin/placement-drives/${encodeURIComponent(item.id)}/approve`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.message || 'Approval failed');
            closeModal();
            await loadPending();
        } catch (err) {
            window.alert(err.message);
        }
    }

    async function loadPending() {
        if (adminView.hidden) return;
        container.innerHTML = '<p class="student-state">Loading pending drive submissions…</p>';
        try {
            const res = await window.campusApiFetch('/api/admin/placement-drives/pending');
            const payload = await res.json();
            if (!res.ok || !payload.success) throw new Error(payload.message || 'Unable to load pending submissions');
            currentItems = Array.isArray(payload.data) ? payload.data : [];
            if (badge) badge.textContent = `Pending: ${currentItems.length}`;

            if (currentItems.length === 0) {
                container.innerHTML = `
                    <div class="cc-empty-state">
                        <p class="cc-empty-title">No pending drive approvals</p>
                        <p class="cc-empty-desc">New placement drive submissions from companies will appear here.</p>
                    </div>
                `;
                return;
            }

            const table = document.createElement('table');
            table.innerHTML = `
                <thead>
                    <tr>
                        <th>Company</th>
                        <th>Job Role</th>
                        <th>Package</th>
                        <th>Min CGPA</th>
                        <th>Deadline</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;
            const tbody = table.querySelector('tbody');
            for (const item of currentItems) {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${escapeHtml(item.companyName)}</strong></td>
                    <td>${escapeHtml(item.jobRole || item.title)}</td>
                    <td>${escapeHtml(item.salaryPackage || '—')}</td>
                    <td>${escapeHtml(item.minimumCgpa ?? '—')}</td>
                    <td>${escapeHtml((item.applicationDeadline || '').replace('T', ' '))}</td>
                    <td style="white-space:nowrap;">
                        <button type="button" class="secondary-button cc-btn-sm" data-action="review">Review</button>
                        <button type="button" class="primary-button cc-btn-sm" data-action="approve">Approve</button>
                        <button type="button" class="danger-button cc-btn-sm" data-action="reject">Reject</button>
                    </td>
                `;
                tr.querySelector('[data-action="review"]').addEventListener('click', () => showReviewModal(item));
                tr.querySelector('[data-action="approve"]').addEventListener('click', () => handleApprove(item));
                tr.querySelector('[data-action="reject"]').addEventListener('click', () => showRejectModal(item));
                tbody.append(tr);
            }
            container.replaceChildren(table);
        } catch (err) {
            if (badge) badge.textContent = 'Pending: —';
            container.innerHTML = `<p class="student-state is-error">${escapeHtml(err.message)}</p>`;
        }
    }

    if (refreshBtn) refreshBtn.addEventListener('click', loadPending);
    const observer = new MutationObserver(() => {
        if (!adminView.hidden) loadPending();
    });
    observer.observe(adminView, { attributes: true, attributeFilter: ['hidden'] });
    if (!adminView.hidden) loadPending();
})();
