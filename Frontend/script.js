'use strict';

const csrfTokenUrl = '/api/auth/csrf';
let csrfToken = null;
const COMPANY_APPLICATION_STATUSES = [
    'submitted',
    'under_review',
    'shortlisted',
    'interview',
    'selected',
    'rejected',
    'withdrawn'
];
const PORTAL_DETAILS = {
    student: {
        label: 'Student Portal',
        caption: 'STUDENT PORTAL',
        loginDescription: 'Sign in with your student account.',
        panelHeadline: 'Discover opportunities built for your academic profile.',
        mismatchLabel: 'student'
    },
    company: {
        label: 'Company / Recruiter Portal',
        caption: 'COMPANY / RECRUITER PORTAL',
        loginDescription: 'Sign in with the credentials provided by your administrator.',
        panelHeadline: 'Review qualified campus talent and coordinate hiring drives.',
        mismatchLabel: 'company / recruiter'
    },
    admin: {
        label: 'Administrator Portal',
        caption: 'ADMINISTRATOR PORTAL',
        loginDescription: 'Sign in with your administrator account.',
        panelHeadline: 'Oversee campus placement operations, approvals, and live metrics.',
        mismatchLabel: 'administrator'
    }
};

const elements = {
    pageShell: document.querySelector('#page-shell'),
    status: document.querySelector('#status-message'),
    headerCaption: document.querySelector('#header-caption'),
    authView: document.querySelector('#auth-view'),
    profileView: document.querySelector('#profile-view'),
    studentSectionProfile: document.querySelector('#student-section-profile'),
    studentProfileSummary: document.querySelector('#student-profile-summary'),
    studentProfileCompletionPct: document.querySelector('#student-profile-completion-pct'),
    studentProfileCompletionBar: document.querySelector('#student-profile-completion-bar'),
    studentProfileCompletionFill: document.querySelector('#student-profile-completion-fill'),
    studentProfileMissingHint: document.querySelector('#student-profile-missing-hint'),
    studentProfileStatusBadge: document.querySelector('#student-profile-status-badge'),
    studentEditProfileBtn: document.querySelector('#student-edit-profile-btn'),
    profileCancelEditBtn: document.querySelector('#profile-cancel-edit-btn'),
    studentGreetingTitle: document.querySelector('#student-greeting-title'),
    studentGreetingSubtitle: document.querySelector('#student-greeting-subtitle'),
    studentPlacementView: document.querySelector('#student-placement-view'),
    studentOverviewCards: document.querySelector('#student-overview-cards'),
    studentPlacementProgress: document.querySelector('#student-placement-progress'),
    studentOverviewRecentApps: document.querySelector('#student-overview-recent-apps'),
    studentOverviewUpcomingInterviews: document.querySelector('#student-overview-upcoming-interviews'),
    studentOverviewRecommended: document.querySelector('#student-overview-recommended'),
    studentOverviewAnnouncements: document.querySelector('#student-overview-announcements'),
    studentOpportunityFilters: document.querySelector('#student-opportunity-filters'),
    studentOpportunitySearch: document.querySelector('#student-opportunity-search'),
    studentLocationFilter: document.querySelector('#student-location-filter'),
    studentEmploymentTypeFilter: document.querySelector('#student-employment-type-filter'),
    studentPackageFilter: document.querySelector('#student-package-filter'),
    studentEligibilityFilter: document.querySelector('#student-eligibility-filter'),
    studentClearFilters: document.querySelector('#student-clear-filters'),
    studentOpportunitiesCount: document.querySelector('#student-opportunities-count'),
    studentOpportunitiesList: document.querySelector('#student-opportunities-list'),
    studentAppSearch: document.querySelector('#student-app-search'),
    studentAppStatusFilter: document.querySelector('#student-app-status-filter'),
    studentAppClearFilters: document.querySelector('#student-app-clear-filters'),
    studentApplicationsCount: document.querySelector('#student-applications-count'),
    studentApplicationsList: document.querySelector('#student-applications-list'),
    studentInterviewsCount: document.querySelector('#student-interviews-count'),
    studentInterviewsUpcomingList: document.querySelector('#student-interviews-upcoming-list'),
    studentInterviewsCompletedList: document.querySelector('#student-interviews-completed-list'),
    studentAnnouncementsCount: document.querySelector('#student-announcements-count'),
    studentAnnouncementsList: document.querySelector('#student-announcements-list'),
    companyView: document.querySelector('#company-view'),
    adminView: document.querySelector('#admin-view'),
    portalSelectionView: document.querySelector('#portal-selection-view'),
    portalLoginView: document.querySelector('#portal-login-view'),
    portalLoginLabel: document.querySelector('#portal-login-label'),
    backToPortals: document.querySelector('#back-to-portals'),
    portalButtons: document.querySelectorAll('.portal-select-button'),
    authTitle: document.querySelector('#auth-title'),
    authDescription: document.querySelector('#auth-description'),
    loginTab: document.querySelector('#login-tab'),
    registerTab: document.querySelector('#register-tab'),
    authTabs: document.querySelector('#auth-tabs'),
    loginForm: document.querySelector('#login-panel'),
    registerForm: document.querySelector('#register-panel'),
    loginEmail: document.querySelector('#login-email'),
    profileEmail: document.querySelector('#profile-email'),
    profileForm: document.querySelector('#profile-form'),
    logoutButton: document.querySelector('#logout-button'),
    companyEmail: document.querySelector('#company-email'),
    companyDetails: document.querySelector('#company-details'),
    companyPlacementDrivesSection: document.querySelector('#company-placement-drives-section'),
    companyPlacementDrivesList: document.querySelector('#company-placement-drives-list'),
    companyApplicationsSection: document.querySelector('#company-applications-section'),
    companyApplicationsList: document.querySelector('#company-applications-list'),
    companyDetailName: document.querySelector('#company-detail-name'),
    companyDetailIndustry: document.querySelector('#company-detail-industry'),
    companyDetailWebsite: document.querySelector('#company-detail-website'),
    companyDetailContactEmail: document.querySelector('#company-detail-contact-email'),
    companyDetailContactPhone: document.querySelector('#company-detail-contact-phone'),
    companyDetailDescription: document.querySelector('#company-detail-description'),
    companyCreateIntro: document.querySelector('#company-create-intro'),
    companyForm: document.querySelector('#company-form'),
    companySubmitButton: document.querySelector('#company-submit-button'),
    companyCancelButton: document.querySelector('#company-cancel-button'),
    companyEditButton: document.querySelector('#company-edit-button'),
    companyDeleteButton: document.querySelector('#company-delete-button'),
    companyLogoutButton: document.querySelector('#company-logout-button'),
    adminWelcome: document.querySelector('#admin-welcome'),
    adminLogoutButton: document.querySelector('#admin-logout-button'),
    adminAnalyticsRefresh: document.querySelector('#admin-analytics-refresh'),
    adminAnalyticsState: document.querySelector('#admin-analytics-state'),
    adminOverviewCards: document.querySelector('#admin-overview-cards'),
    applicationStatusChart: document.querySelector('#application-status-chart'),
    departmentStatisticsChart: document.querySelector('#department-statistics-chart'),
    companyStatisticsChart: document.querySelector('#company-statistics-chart'),
    recentApplicationsTable: document.querySelector('#recent-applications-table'),
    upcomingInterviewsTable: document.querySelector('#upcoming-interviews-table'),
    adminCompanyAccountForm: document.querySelector('#admin-company-account-form'),
    adminCompanyAccountSubmit: document.querySelector('#admin-company-account-submit'),
    placementDriveForm: document.querySelector('#placement-drive-form'),
    placementDriveCompany: document.querySelector('#placement-drive-form [name="companyId"]'),
    placementDriveSubmit: document.querySelector('#placement-drive-submit'),
    placementDriveCancel: document.querySelector('#placement-drive-cancel'),
    placementDriveCompanyHint: document.querySelector('#placement-drive-company-hint'),
    placementDriveList: document.querySelector('#placement-drive-list')
};

let currentCompany = null;
let selectedPortal = null;
let currentStudentUser = null;
let currentStudentProfile = null;
let studentOpportunities = [];
let studentApplications = [];
let studentInterviews = [];
let studentAnnouncements = [];
let placementCompanies = [];
let placementDrives = [];
let toastDismissTimer;
let editingPlacementDriveId = null;

const studentProfileSummary = elements.studentProfileSummary;

class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

function setStatus(message, type = 'info') {
    elements.status.textContent = message;
    elements.status.className = `status-message${message ? ` is-${type}` : ''}`;
}

function showToast(message, type = 'success') {
    let toast = document.querySelector('#cc-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'cc-toast';
        toast.className = 'cc-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        document.body.append(toast);
    }
    window.clearTimeout(toastDismissTimer);
    toast.className = `cc-toast is-${type}`;
    toast.textContent = message;
    toast.hidden = false;
    toastDismissTimer = window.setTimeout(() => {
        toast.hidden = true;
    }, 4200);
}

async function request(path, { method = 'GET', body, csrf = false } = {}) {
    const headers = {};
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }
    if (csrf) {
        if (!csrfToken) {
            throw new Error('Security token is not ready. Refresh the page and try again.');
        }
        headers['X-CSRF-Token'] = csrfToken;
    }

    let response;
    try {
        response = await window.campusApiFetch(path, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    } catch {
        throw new Error('Could not reach the server. Check your connection and try again.');
    }

    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error('The server returned an unreadable response. Please try again.');
    }

    if (!response.ok) {
        throw new ApiError(payload.message || 'The request could not be completed.', response.status);
    }

    return payload;
}

function showAuth(mode = 'portal') {
    elements.authView.hidden = false;
    elements.profileView.hidden = true;
    elements.studentPlacementView.hidden = true;
    elements.companyView.hidden = true;
    elements.adminView.hidden = true;

    if (mode === 'portal' || !selectedPortal) {
        selectedPortal = null;
        elements.pageShell.classList.remove('is-auth');
        elements.pageShell.classList.add('is-landing');
        elements.portalSelectionView.hidden = false;
        elements.portalLoginView.hidden = true;
        elements.headerCaption.textContent = 'CHOOSE YOUR PORTAL';
        return;
    }

    elements.pageShell.classList.remove('is-landing');
    elements.pageShell.classList.add('is-auth');
    elements.portalSelectionView.hidden = true;
    elements.portalLoginView.hidden = false;
    elements.headerCaption.textContent = PORTAL_DETAILS[selectedPortal].caption;
    setAuthMode(mode);
}

function openPortalLogin(portal) {
    if (!Object.hasOwn(PORTAL_DETAILS, portal)) {
        throw new Error('The selected portal is not available.');
    }

    selectedPortal = portal;
    elements.pageShell.classList.remove('is-landing');
    elements.pageShell.classList.add('is-auth');
    elements.portalSelectionView.hidden = true;
    elements.portalLoginView.hidden = false;
    elements.portalLoginLabel.textContent = PORTAL_DETAILS[portal].label.toUpperCase();
    elements.headerCaption.textContent = PORTAL_DETAILS[portal].caption;
    const panelHeadline = document.querySelector('#cc-login-panel-headline');
    if (panelHeadline && PORTAL_DETAILS[portal].panelHeadline) {
        panelHeadline.textContent = PORTAL_DETAILS[portal].panelHeadline;
    }
    setAuthMode('login');
    setStatus('');
}

function setAuthMode(mode) {
    const canRegister = selectedPortal === 'student';
    const isRegister = mode === 'register' && canRegister;
    const isLogin = !isRegister;
    const portal = PORTAL_DETAILS[selectedPortal || 'student'];
    elements.authTitle.textContent = isLogin
        ? `Sign in to ${portal.label}`
        : 'Create your student account';
    elements.authDescription.textContent = isLogin
        ? portal.loginDescription
        : 'Create your student account, then complete your profile.';
    elements.authTabs.hidden = !canRegister;
    elements.loginTab.classList.toggle('is-active', isLogin);
    elements.registerTab.classList.toggle('is-active', isRegister);
    elements.loginTab.setAttribute('aria-selected', String(isLogin));
    elements.registerTab.setAttribute('aria-selected', String(isRegister));
    elements.loginForm.hidden = !isLogin;
    elements.registerForm.hidden = !isRegister;
}

function showProfile(user) {
    currentStudentUser = user;
    elements.pageShell.classList.remove('is-landing');
    elements.pageShell.classList.add('is-auth');
    elements.authView.hidden = true;
    elements.profileView.hidden = false;
    elements.studentPlacementView.hidden = false;
    elements.companyView.hidden = true;
    elements.adminView.hidden = true;
    elements.headerCaption.textContent = 'STUDENT · OVERVIEW';
    elements.profileEmail.textContent = user.email;
    if (window.ccStudentNav) {
        window.ccStudentNav.go('overview');
    }
}

async function refreshCsrfToken() {
    const result = await request(csrfTokenUrl);
    csrfToken = result.data.csrfToken;
}

function getStudentProfileCompletion(profile) {
    const checks = [
        ['First name', profile?.firstName],
        ['Last name', profile?.lastName],
        ['Student number', profile?.studentNumber],
        ['Phone', profile?.phone],
        ['Department', profile?.departmentId],
        ['Degree program', profile?.degreeProgram],
        ['Graduation year', profile?.graduationYear],
        ['CGPA', profile?.cgpa]
    ];
    const missing = checks
        .filter(([, val]) => val === null || val === undefined || String(val).trim() === '')
        .map(([label]) => label);
    const filled = checks.length - missing.length;
    const pct = Math.round((filled / checks.length) * 100);
    return { pct, filled, total: checks.length, missing };
}

function getStudentGreetingPrefix() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

function renderProfile(profile) {
    const form = elements.profileForm.elements;
    form.firstName.value = profile.firstName || '';
    form.lastName.value = profile.lastName || '';
    form.studentNumber.value = profile.studentNumber || '';
    form.phone.value = profile.phone || '';
    form.departmentId.value = profile.departmentId ?? '';
    form.degreeProgram.value = profile.degreeProgram || '';
    form.graduationYear.value = profile.graduationYear ?? '';
    form.cgpa.value = profile.cgpa ?? '';
}

function resolveDepartmentName(departmentId) {
    if (departmentId === null || departmentId === undefined || departmentId === '') {
        return null;
    }
    const map = window.ccDepartmentsMap;
    if (map instanceof Map && map.has(String(departmentId))) {
        return map.get(String(departmentId));
    }
    return `Department #${departmentId}`;
}

function createProfileField(label, value, formatter = null) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    const isEmpty = value === null || value === undefined || String(value).trim() === '';
    if (isEmpty) {
        dd.className = 'is-missing';
        dd.textContent = 'Not provided';
    } else {
        dd.textContent = formatter ? formatter(value) : String(value);
    }
    wrap.append(dt, dd);
    return wrap;
}

function renderStudentDashboard(profile) {
    const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
    const initials = `${(profile.firstName || '')[0] || ''}${(profile.lastName || '')[0] || ''}`.toUpperCase() || 'ST';
    const completion = getStudentProfileCompletion(profile);

    if (elements.studentGreetingTitle) {
        elements.studentGreetingTitle.textContent = `${getStudentGreetingPrefix()}, ${fullName || 'Student'}`;
    }
    if (elements.studentProfileCompletionPct) {
        elements.studentProfileCompletionPct.textContent = `${completion.pct}% (${completion.filled}/${completion.total} fields)`;
    }
    if (elements.studentProfileCompletionBar) {
        elements.studentProfileCompletionBar.setAttribute('aria-valuenow', String(completion.pct));
    }
    if (elements.studentProfileCompletionFill) {
        elements.studentProfileCompletionFill.style.width = `${completion.pct}%`;
    }
    if (elements.studentProfileMissingHint) {
        elements.studentProfileMissingHint.textContent = completion.missing.length === 0
            ? 'All required and optional profile fields are filled.'
            : `Missing: ${completion.missing.join(', ')}`;
    }
    if (elements.studentProfileStatusBadge) {
        elements.studentProfileStatusBadge.className = `cc-status-badge ${completion.pct === 100 ? 'is-selected' : 'is-warning'}`;
        elements.studentProfileStatusBadge.textContent = completion.pct === 100 ? 'Profile Complete' : 'Action Recommended';
    }

    studentProfileSummary.replaceChildren();
    const grid = document.createElement('div');
    grid.className = 'cc-profile-grid';

    // Card 1: Personal & Contact Information
    const personalCard = document.createElement('section');
    personalCard.className = 'cc-panel';
    const identityBar = document.createElement('div');
    identityBar.className = 'cc-profile-identity-bar';
    const avatar = document.createElement('div');
    avatar.className = 'cc-profile-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = initials;
    const idMeta = document.createElement('div');
    const idEyebrow = document.createElement('p');
    idEyebrow.className = 'eyebrow';
    idEyebrow.textContent = 'PERSONAL & CONTACT';
    const idName = document.createElement('h3');
    idName.style.margin = '0 0 2px';
    idName.textContent = fullName || 'Student Profile';
    const idMail = document.createElement('p');
    idMail.className = 'cc-section-sub';
    idMail.textContent = currentStudentUser?.email || '';
    idMeta.append(idEyebrow, idName, idMail);
    identityBar.append(avatar, idMeta);

    const personalDl = document.createElement('dl');
    personalDl.className = 'cc-profile-dl';
    personalDl.append(
        createProfileField('Student Number', profile.studentNumber),
        createProfileField('Email Address', currentStudentUser?.email),
        createProfileField('Phone Number', profile.phone),
        createProfileField('Full Name', fullName || null)
    );
    personalCard.append(identityBar, personalDl);

    // Card 2: Academic Information
    const academicCard = document.createElement('section');
    academicCard.className = 'cc-panel';
    const acadHead = document.createElement('div');
    acadHead.className = 'cc-panel-head';
    const acadTitleWrap = document.createElement('div');
    const acadEyebrow = document.createElement('p');
    acadEyebrow.className = 'eyebrow';
    acadEyebrow.textContent = 'ACADEMIC RECORD';
    const acadTitle = document.createElement('h3');
    acadTitle.textContent = 'Education & Eligibility Details';
    acadTitleWrap.append(acadEyebrow, acadTitle);
    acadHead.append(acadTitleWrap);

    const academicDl = document.createElement('dl');
    academicDl.className = 'cc-profile-dl';
    academicDl.append(
        createProfileField('Department', resolveDepartmentName(profile.departmentId)),
        createProfileField('Degree / Program', profile.degreeProgram),
        createProfileField('CGPA', profile.cgpa, (val) => `${Number(val).toFixed(2)} / 10`),
        createProfileField('Graduation Year', profile.graduationYear)
    );
    academicCard.append(acadHead, academicDl);

    grid.append(personalCard, academicCard);
    studentProfileSummary.append(grid);
}

function createEmptyStateElement(title, description, actionLabel = '', onAction = null) {
    const wrap = document.createElement('div');
    wrap.className = 'cc-empty-state';
    const heading = document.createElement('p');
    heading.className = 'cc-empty-title';
    heading.textContent = title;
    wrap.append(heading);
    if (description) {
        const desc = document.createElement('p');
        desc.className = 'cc-empty-desc';
        desc.textContent = description;
        wrap.append(desc);
    }
    if (actionLabel && typeof onAction === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'secondary-button cc-btn-sm';
        btn.textContent = actionLabel;
        btn.addEventListener('click', onAction);
        wrap.append(btn);
    }
    return wrap;
}

let studentOpportunitiesReady = false;
let studentApplicationsReady = false;
let studentInterviewsReady = false;
let studentAnnouncementsReady = false;

function setStudentListState(container, message, type = 'loading') {
    if (!container) return;
    const state = document.createElement('p');
    state.className = `student-state is-${type}`;
    state.textContent = message;
    container.setAttribute('aria-busy', type === 'loading' ? 'true' : 'false');
    container.replaceChildren(state);
}

function setStudentOverviewState(message, type = 'loading') {
    setStudentListState(elements.studentOverviewCards, message, type);
    setStudentListState(elements.studentPlacementProgress, message, type);
}

function setStudentFilterOptions(select, placeholder, values) {
    if (!select) return;
    const selectedValue = select.value;
    const fragment = document.createDocumentFragment();
    const placeholderOption = document.createElement('option');
    placeholderOption.value = '';
    placeholderOption.textContent = placeholder;
    fragment.append(placeholderOption);

    for (const value of values) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        fragment.append(option);
    }

    select.replaceChildren(fragment);
    if (values.includes(selectedValue)) {
        select.value = selectedValue;
    }
}

function populateStudentOpportunityFilters(opportunities) {
    const distinctValues = (getValue) => [...new Set(
        opportunities.map(getValue)
            .filter((value) => value !== null && value !== undefined && String(value).trim())
            .map((value) => String(value).trim())
    )].sort((first, second) => first.localeCompare(second));

    setStudentFilterOptions(
        elements.studentLocationFilter,
        'All locations',
        distinctValues((opportunity) => opportunity.location)
    );
    setStudentFilterOptions(
        elements.studentPackageFilter,
        'All packages',
        distinctValues((opportunity) => opportunity.salaryPackage)
    );
}

function formatEmploymentType(value) {
    if (!value) return 'Not specified';
    const labels = {
        full_time: 'Full-time',
        internship: 'Internship',
        contract: 'Contract'
    };
    return labels[value] || String(value).replace(/_/g, ' ');
}

function getFilteredStudentOpportunities() {
    const query = (elements.studentOpportunitySearch?.value || '').trim().toLocaleLowerCase();
    const location = elements.studentLocationFilter?.value || '';
    const employmentType = elements.studentEmploymentTypeFilter?.value || '';
    const packageValue = elements.studentPackageFilter?.value || '';
    const eligibility = elements.studentEligibilityFilter?.value || '';

    return studentOpportunities.filter((opportunity) => {
        const searchableText = [
            opportunity.companyName,
            opportunity.jobRole,
            opportunity.location,
            opportunity.description,
            opportunity.salaryPackage
        ].filter(Boolean).join(' ').toLocaleLowerCase();
        if (query && !searchableText.includes(query)) return false;
        if (location && (opportunity.location || '').trim() !== location) return false;
        if (employmentType && opportunity.employmentType !== employmentType) return false;
        if (packageValue && (opportunity.salaryPackage || '').trim() !== packageValue) return false;
        if (eligibility === 'eligible' && !opportunity.eligibility?.eligible) return false;
        if (eligibility === 'ineligible' && (!opportunity.eligibility || opportunity.eligibility.eligible)) return false;
        if (eligibility === 'applied' && !opportunity.application) return false;
        return true;
    });
}

function clearStudentOpportunityFilters() {
    if (elements.studentOpportunityFilters) {
        elements.studentOpportunityFilters.reset();
    }
    renderStudentOpportunities();
}

function renderStudentOpportunities() {
    const container = elements.studentOpportunitiesList;
    if (!container) return;
    container.setAttribute('aria-busy', 'false');
    container.replaceChildren();

    const filteredOpportunities = getFilteredStudentOpportunities();
    if (elements.studentOpportunitiesCount) {
        elements.studentOpportunitiesCount.textContent = studentOpportunities.length === 0
            ? '0 opportunities'
            : `Showing ${filteredOpportunities.length} of ${studentOpportunities.length}`;
    }

    if (studentOpportunities.length === 0) {
        container.append(createEmptyStateElement(
            'No placement opportunities available',
            'Approved campus placement drives with open deadlines will appear here.'
        ));
        return;
    }

    if (filteredOpportunities.length === 0) {
        container.append(createEmptyStateElement(
            'No matching opportunities found',
            'Try broadening your search terms or clearing one of the active filters.',
            'Clear filters',
            clearStudentOpportunityFilters
        ));
        return;
    }

    for (const opportunity of filteredOpportunities) {
        const card = document.createElement('article');
        card.className = 'cc-opportunity-card';

        const header = document.createElement('div');
        header.className = 'cc-opp-header';
        const titleWrap = document.createElement('div');
        const title = document.createElement('h4');
        title.className = 'cc-opp-title';
        title.textContent = opportunity.jobRole || 'Placement opportunity';
        const company = document.createElement('p');
        company.className = 'cc-opp-company';
        company.textContent = opportunity.companyName || 'Company';
        titleWrap.append(title, company);

        const isEligible = Boolean(opportunity.eligibility?.eligible);
        const badge = document.createElement('span');
        if (opportunity.application) {
            badge.className = `cc-status-badge is-${opportunity.application.status}`;
            badge.textContent = `Applied · ${formatApplicationStatus(opportunity.application.status)}`;
        } else {
            badge.className = `cc-status-badge ${isEligible ? 'is-eligible' : 'is-ineligible'}`;
            badge.textContent = isEligible ? 'Eligible' : 'Not eligible';
        }
        header.append(titleWrap, badge);

        const metaGrid = document.createElement('dl');
        metaGrid.className = 'cc-opp-meta-grid';
        window.ccAppendPlacementDetail(metaGrid, 'Package', opportunity.salaryPackage || 'Not specified');
        window.ccAppendPlacementDetail(metaGrid, 'Location', opportunity.location || 'Not specified');
        window.ccAppendPlacementDetail(metaGrid, 'Type', formatEmploymentType(opportunity.employmentType));
        window.ccAppendPlacementDetail(
            metaGrid,
            'Minimum CGPA',
            opportunity.minimumCgpa !== null && opportunity.minimumCgpa !== undefined
                ? Number(opportunity.minimumCgpa).toFixed(2)
                : 'No minimum'
        );
        window.ccAppendPlacementDetail(
            metaGrid,
            'Deadline',
            opportunity.applicationDeadline
                ? formatApplicationDateTime(opportunity.applicationDeadline)
                : 'No deadline'
        );

        card.append(header, metaGrid);

        if (opportunity.description) {
            const description = document.createElement('p');
            description.className = 'cc-opp-desc';
            description.textContent = opportunity.description;
            card.append(description);
        }

        if (!isEligible && Array.isArray(opportunity.eligibility?.reasons)
            && opportunity.eligibility.reasons.length > 0) {
            const reasons = document.createElement('ul');
            reasons.className = 'student-eligibility-reasons';
            for (const reason of opportunity.eligibility.reasons) {
                const item = document.createElement('li');
                item.textContent = reason;
                reasons.append(item);
            }
            card.append(reasons);
        }

        const footer = document.createElement('div');
        footer.className = 'cc-opp-footer';

        const applyButton = document.createElement('button');
        applyButton.className = 'primary-button';
        applyButton.type = 'button';
        if (opportunity.application) {
            applyButton.textContent = `Applied — ${formatApplicationStatus(opportunity.application.status)}`;
            applyButton.disabled = true;
        } else if (!isEligible) {
            applyButton.textContent = 'Not eligible to apply';
            applyButton.disabled = true;
        } else {
            applyButton.textContent = 'Apply Now';
            applyButton.addEventListener('click', () => {
                handleStudentApplication(opportunity.jobOpeningId, applyButton);
            });
        }
        footer.append(applyButton);

        if (!isEligible && !opportunity.application) {
            const profileHintBtn = document.createElement('button');
            profileHintBtn.type = 'button';
            profileHintBtn.className = 'text-button';
            profileHintBtn.textContent = 'Review Profile';
            profileHintBtn.addEventListener('click', () => {
                if (window.ccStudentNav) window.ccStudentNav.go('profile');
            });
            footer.append(profileHintBtn);
        }

        card.append(footer);
        container.append(card);
    }
}

async function loadStudentPlacementDrives() {
    setStudentListState(elements.studentOpportunitiesList, 'Loading placement opportunities…');
    try {
        const result = await request('/api/students/opportunities');
        studentOpportunities = result.data || [];
        studentOpportunitiesReady = true;
        populateStudentOpportunityFilters(studentOpportunities);
        renderStudentOpportunities();
        renderStudentOverview();
    } catch (error) {
        setStudentListState(
            elements.studentOpportunitiesList,
            `Placement opportunities could not be loaded: ${error.message}`,
            'error'
        );
        throw error;
    }
}

function formatApplicationStatus(status) {
    return String(status)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatApplicationDate(value) {
    if (!value) return '—';
    const date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) {
        return String(value);
    }
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatApplicationDateTime(value) {
    if (!value) return '—';
    const date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });
}

function isInterviewUpcoming(interview) {
    if (!interview || interview.status !== 'scheduled') return false;
    if (!interview.scheduledAt) return true;
    const dt = new Date(String(interview.scheduledAt).replace(' ', 'T'));
    return Number.isNaN(dt.getTime()) || dt.getTime() >= Date.now();
}

function renderStudentOverview() {
    if (!studentOpportunitiesReady || !studentApplicationsReady) return;

    const completion = currentStudentProfile
        ? getStudentProfileCompletion(currentStudentProfile)
        : { pct: 0, filled: 0, total: 8, missing: [] };
    const eligibleCount = studentOpportunities.filter((item) => item.eligibility?.eligible).length;
    const shortlistedCount = studentApplications.filter((item) => item.status === 'shortlisted').length;
    const upcomingInterviews = studentInterviews.filter(isInterviewUpcoming);

    const kpis = [
        {
            label: 'Profile Completion',
            value: `${completion.pct}%`,
            hint: completion.pct === 100 ? 'Ready for drives' : `${completion.missing.length} fields missing`,
            accent: 'is-teal',
            nav: 'profile'
        },
        {
            label: 'Total Applications',
            value: new Intl.NumberFormat().format(studentApplications.length),
            hint: 'Submitted across drives',
            accent: '',
            nav: 'applications'
        },
        {
            label: 'Eligible Opportunities',
            value: new Intl.NumberFormat().format(eligibleCount),
            hint: `Out of ${studentOpportunities.length} open roles`,
            accent: 'is-navy',
            nav: 'opportunities'
        },
        {
            label: 'Shortlisted',
            value: new Intl.NumberFormat().format(shortlistedCount),
            hint: 'Applications shortlisted',
            accent: 'is-warning',
            nav: 'applications'
        },
        {
            label: 'Upcoming Interviews',
            value: studentInterviewsReady
                ? new Intl.NumberFormat().format(upcomingInterviews.length)
                : '—',
            hint: 'Scheduled rounds',
            accent: 'is-success',
            nav: 'interviews'
        }
    ];

    const cardFragment = document.createDocumentFragment();
    for (const kpi of kpis) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `student-overview-card cc-kpi-link ${kpi.accent}`.trim();
        card.addEventListener('click', () => {
            if (window.ccStudentNav) window.ccStudentNav.go(kpi.nav);
        });
        const label = document.createElement('span');
        label.className = 'cc-kpi-label';
        label.textContent = kpi.label;
        const count = document.createElement('strong');
        count.className = 'cc-kpi-value';
        count.textContent = kpi.value;
        const hint = document.createElement('small');
        hint.className = 'cc-kpi-hint';
        hint.textContent = kpi.hint;
        card.append(label, count, hint);
        cardFragment.append(card);
    }
    elements.studentOverviewCards.setAttribute('aria-busy', 'false');
    elements.studentOverviewCards.replaceChildren(cardFragment);

    // Placement Journey visual pipeline + bars
    const countBy = (statuses) => studentApplications.filter((a) => statuses.includes(a.status)).length;
    const pipelineCounts = [
        ['Submitted', studentApplications.length],
        ['Under Review', countBy(['under_review', 'shortlisted', 'interview', 'selected'])],
        ['Shortlisted', countBy(['shortlisted', 'interview', 'selected'])],
        ['Interview', countBy(['interview', 'selected'])],
        ['Selected', countBy(['selected'])]
    ];

    const progressFragment = document.createDocumentFragment();
    const pipeline = document.createElement('div');
    pipeline.className = 'cc-journey-pipeline';
    for (const [stageName, stageCount] of pipelineCounts) {
        const step = document.createElement('div');
        step.className = `cc-journey-step${stageCount > 0 ? ' has-items' : ''}`;
        const lbl = document.createElement('div');
        lbl.className = 'cc-journey-step-label';
        lbl.textContent = stageName;
        const val = document.createElement('div');
        val.className = 'cc-journey-step-count';
        val.textContent = String(stageCount);
        step.append(lbl, val);
        pipeline.append(step);
    }
    progressFragment.append(pipeline);

    if (studentApplications.length === 0) {
        progressFragment.append(createEmptyStateElement(
            'Start your placement journey',
            'Apply to an eligible placement drive to track your stage progression here.',
            'Browse Opportunities',
            () => window.ccStudentNav && window.ccStudentNav.go('opportunities')
        ));
    } else {
        const maxApplications = Math.max(studentApplications.length, 1);
        const bars = [
            ['Applications submitted', pipelineCounts[0][1], ''],
            ['Shortlisted or beyond', pipelineCounts[2][1], 'is-teal'],
            ['Interview stage or beyond', pipelineCounts[3][1], 'is-teal'],
            ['Selected', pipelineCounts[4][1], 'is-success']
        ];
        for (const [label, value, fillClass] of bars) {
            const row = document.createElement('div');
            row.className = 'student-progress-row';
            const heading = document.createElement('div');
            heading.className = 'student-progress-heading';
            const stage = document.createElement('span');
            stage.textContent = label;
            const count = document.createElement('strong');
            count.textContent = `${value} / ${studentApplications.length}`;
            heading.append(stage, count);
            const track = document.createElement('div');
            track.className = 'student-progress-track';
            track.setAttribute('role', 'meter');
            track.setAttribute('aria-label', `${label}: ${value} of ${studentApplications.length} applications`);
            track.setAttribute('aria-valuemin', '0');
            track.setAttribute('aria-valuemax', String(studentApplications.length));
            track.setAttribute('aria-valuenow', String(value));
            const fill = document.createElement('span');
            if (fillClass) fill.className = fillClass;
            fill.style.width = `${Math.min((value / maxApplications) * 100, 100)}%`;
            track.append(fill);
            row.append(heading, track);
            progressFragment.append(row);
        }
    }
    elements.studentPlacementProgress.setAttribute('aria-busy', 'false');
    elements.studentPlacementProgress.replaceChildren(progressFragment);

    renderStudentOverviewSummaries();
}

function renderStudentOverviewSummaries() {
    // 1. Recent Applications (top 4)
    if (elements.studentOverviewRecentApps) {
        const recent = studentApplications.slice(0, 4);
        if (recent.length === 0) {
            elements.studentOverviewRecentApps.replaceChildren(
                createEmptyStateElement('No applications yet', 'Your submitted applications will appear here.')
            );
        } else {
            const frag = document.createDocumentFragment();
            for (const app of recent) {
                const item = document.createElement('div');
                item.className = 'cc-mini-item';
                const main = document.createElement('div');
                main.className = 'cc-mini-item-main';
                const title = document.createElement('p');
                title.className = 'cc-mini-item-title';
                title.textContent = app.jobRole;
                const sub = document.createElement('p');
                sub.className = 'cc-mini-item-sub';
                sub.textContent = `${app.companyName} · ${formatApplicationDate(app.appliedAt)}`;
                main.append(title, sub);
                const badge = document.createElement('span');
                badge.className = `cc-status-badge is-${app.status}`;
                badge.textContent = formatApplicationStatus(app.status);
                item.append(main, badge);
                frag.append(item);
            }
            elements.studentOverviewRecentApps.replaceChildren(frag);
        }
    }

    // 2. Upcoming Interviews (top 3)
    if (elements.studentOverviewUpcomingInterviews && studentInterviewsReady) {
        const upcoming = studentInterviews.filter(isInterviewUpcoming).slice(0, 3);
        if (upcoming.length === 0) {
            elements.studentOverviewUpcomingInterviews.replaceChildren(
                createEmptyStateElement('No upcoming interviews', 'Scheduled interview rounds will appear here.')
            );
        } else {
            const frag = document.createDocumentFragment();
            for (const iv of upcoming) {
                const item = document.createElement('div');
                item.className = 'cc-mini-item';
                const main = document.createElement('div');
                main.className = 'cc-mini-item-main';
                const title = document.createElement('p');
                title.className = 'cc-mini-item-title';
                title.textContent = `${iv.companyName} · ${iv.jobRole}`;
                const sub = document.createElement('p');
                sub.className = 'cc-mini-item-sub';
                sub.textContent = `Round ${iv.roundNumber} · ${formatApplicationDateTime(iv.scheduledAt)} · ${iv.interviewMode === 'online' ? 'Online' : 'In-person'}`;
                main.append(title, sub);
                if (iv.meetingLink && /^https?:\/\//i.test(iv.meetingLink)) {
                    const join = document.createElement('a');
                    join.href = iv.meetingLink;
                    join.target = '_blank';
                    join.rel = 'noopener noreferrer';
                    join.className = 'secondary-button cc-btn-sm';
                    join.textContent = 'Join';
                    item.append(main, join);
                } else {
                    const badge = document.createElement('span');
                    badge.className = 'cc-status-badge is-scheduled';
                    badge.textContent = 'Scheduled';
                    item.append(main, badge);
                }
                frag.append(item);
            }
            elements.studentOverviewUpcomingInterviews.replaceChildren(frag);
        }
    }

    // 3. Recommended Opportunities (eligible, unapplied, up to 3)
    if (elements.studentOverviewRecommended) {
        const recommended = studentOpportunities
            .filter((o) => o.eligibility?.eligible && !o.application)
            .slice(0, 3);
        if (recommended.length === 0) {
            elements.studentOverviewRecommended.replaceChildren(
                createEmptyStateElement(
                    'No new eligible drives to apply',
                    studentOpportunities.length > 0
                        ? 'You have already applied or current drives require different eligibility.'
                        : 'New placement drives will appear here when published.'
                )
            );
        } else {
            const frag = document.createDocumentFragment();
            for (const opp of recommended) {
                const item = document.createElement('div');
                item.className = 'cc-mini-item';
                const main = document.createElement('div');
                main.className = 'cc-mini-item-main';
                const title = document.createElement('p');
                title.className = 'cc-mini-item-title';
                title.textContent = opp.jobRole;
                const sub = document.createElement('p');
                sub.className = 'cc-mini-item-sub';
                sub.textContent = [
                    opp.companyName,
                    opp.salaryPackage,
                    opp.location
                ].filter(Boolean).join(' · ');
                main.append(title, sub);
                const viewBtn = document.createElement('button');
                viewBtn.type = 'button';
                viewBtn.className = 'secondary-button cc-btn-sm';
                viewBtn.textContent = 'View';
                viewBtn.addEventListener('click', () => {
                    if (window.ccStudentNav) window.ccStudentNav.go('opportunities');
                });
                item.append(main, viewBtn);
                frag.append(item);
            }
            elements.studentOverviewRecommended.replaceChildren(frag);
        }
    }

    // 4. Latest Announcements (top 3)
    if (elements.studentOverviewAnnouncements && studentAnnouncementsReady) {
        const latest = studentAnnouncements.slice(0, 3);
        if (latest.length === 0) {
            elements.studentOverviewAnnouncements.replaceChildren(
                createEmptyStateElement('No announcements', 'Campus placement notices will appear here.')
            );
        } else {
            const frag = document.createDocumentFragment();
            for (const ann of latest) {
                const item = document.createElement('div');
                item.className = 'cc-mini-item';
                const main = document.createElement('div');
                main.className = 'cc-mini-item-main';
                const title = document.createElement('p');
                title.className = 'cc-mini-item-title';
                title.textContent = ann.title;
                const sub = document.createElement('p');
                sub.className = 'cc-mini-item-sub';
                const preview = ann.message && ann.message.length > 90
                    ? `${ann.message.slice(0, 90)}…`
                    : (ann.message || '');
                sub.textContent = `${formatApplicationDate(ann.publishedAt)} · ${preview}`;
                main.append(title, sub);
                item.append(main);
                frag.append(item);
            }
            elements.studentOverviewAnnouncements.replaceChildren(frag);
        }
    }
}

function getFilteredStudentApplications() {
    const query = (elements.studentAppSearch?.value || '').trim().toLocaleLowerCase();
    const status = (elements.studentAppStatusFilter?.value || '').trim();
    return studentApplications.filter((app) => {
        if (status && app.status !== status) return false;
        if (!query) return true;
        const text = `${app.jobRole || ''} ${app.companyName || ''} ${app.latestUpdate || ''}`.toLocaleLowerCase();
        return text.includes(query);
    });
}

function clearStudentApplicationFilters() {
    if (elements.studentAppSearch) elements.studentAppSearch.value = '';
    if (elements.studentAppStatusFilter) elements.studentAppStatusFilter.value = '';
    renderStudentApplications(studentApplications);
}

function renderStudentApplications(applications) {
    const container = elements.studentApplicationsList;
    if (!container) return;
    container.setAttribute('aria-busy', 'false');
    container.replaceChildren();

    const filtered = getFilteredStudentApplications();
    if (elements.studentApplicationsCount) {
        elements.studentApplicationsCount.textContent = applications.length === 0
            ? '0 applications'
            : `Showing ${filtered.length} of ${applications.length}`;
    }

    if (applications.length === 0) {
        container.append(createEmptyStateElement(
            'No applications submitted yet',
            'Explore eligible placement drives and submit your first application.',
            'Browse Opportunities',
            () => window.ccStudentNav && window.ccStudentNav.go('opportunities')
        ));
        return;
    }

    if (filtered.length === 0) {
        container.append(createEmptyStateElement(
            'No applications match your filters',
            'Adjust your search or status filter to view your applications.',
            'Clear filters',
            clearStudentApplicationFilters
        ));
        return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'cc-table-wrap';
    const table = document.createElement('table');
    table.className = 'cc-table cc-table-applications';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const label of ['Job Title', 'Company', 'Applied Date', 'Current Status', 'Latest Update']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const application of filtered) {
        const tr = document.createElement('tr');

        const roleTd = document.createElement('td');
        roleTd.dataset.label = 'Job Title';
        const roleStrong = document.createElement('strong');
        roleStrong.textContent = application.jobRole || 'Role';
        roleTd.append(roleStrong);

        const companyTd = document.createElement('td');
        companyTd.dataset.label = 'Company';
        companyTd.textContent = application.companyName || 'Company';

        const appliedTd = document.createElement('td');
        appliedTd.dataset.label = 'Applied Date';
        appliedTd.textContent = formatApplicationDate(application.appliedAt);

        const statusTd = document.createElement('td');
        statusTd.dataset.label = 'Current Status';
        const statusBadge = document.createElement('span');
        statusBadge.className = `cc-status-badge is-${application.status}`;
        statusBadge.textContent = formatApplicationStatus(application.status);
        statusTd.append(statusBadge);

        const updateTd = document.createElement('td');
        updateTd.dataset.label = 'Latest Update';
        const updateParts = [];
        if (application.latestUpdate) updateParts.push(application.latestUpdate);
        const updateDate = application.updatedAt || application.appliedAt;
        if (updateDate) updateParts.push(formatApplicationDateTime(updateDate));
        updateTd.textContent = updateParts.length > 0 ? updateParts.join(' · ') : 'Submitted';

        tr.append(roleTd, companyTd, appliedTd, statusTd, updateTd);
        tbody.append(tr);
    }

    table.append(thead, tbody);
    wrap.append(table);
    container.append(wrap);
}

async function loadStudentApplications() {
    setStudentListState(elements.studentApplicationsList, 'Loading your applications…');
    try {
        const result = await request('/api/students/applications');
        studentApplications = result.data || [];
        studentApplicationsReady = true;
        renderStudentApplications(studentApplications);
        renderStudentOverview();
    } catch (error) {
        setStudentListState(
            elements.studentApplicationsList,
            `Your applications could not be loaded: ${error.message}`,
            'error'
        );
        throw error;
    }
}

function buildInterviewCard(item) {
    const card = document.createElement('article');
    card.className = `cc-interview-card is-${item.status || 'scheduled'}`;

    const head = document.createElement('div');
    head.className = 'cc-interview-head';
    const titleWrap = document.createElement('div');
    const role = document.createElement('h4');
    role.textContent = `${item.jobRole || 'Interview'} — Round ${item.roundNumber}`;
    const company = document.createElement('p');
    company.className = 'cc-interview-company';
    company.textContent = item.companyName || 'Company';
    titleWrap.append(role, company);

    const statusBadge = document.createElement('span');
    statusBadge.className = `cc-status-badge is-${item.status || 'scheduled'}`;
    statusBadge.textContent = formatApplicationStatus(item.status || 'scheduled');
    head.append(titleWrap, statusBadge);

    const dt = item.scheduledAt ? new Date(String(item.scheduledAt).replace(' ', 'T')) : null;
    const validDt = dt && !Number.isNaN(dt.getTime());
    const dateStr = validDt
        ? dt.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
        : 'TBD';
    const timeStr = validDt
        ? dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
        : 'TBD';

    const meta = document.createElement('dl');
    meta.className = 'cc-interview-meta';
    window.ccAppendPlacementDetail(meta, 'Date', dateStr);
    window.ccAppendPlacementDetail(meta, 'Time', timeStr);
    window.ccAppendPlacementDetail(meta, 'Mode', item.interviewMode === 'online' ? 'Online' : 'In-person');
    window.ccAppendPlacementDetail(
        meta,
        item.interviewMode === 'online' ? 'Meeting Link' : 'Venue',
        item.interviewMode === 'online'
            ? (item.meetingLink ? 'Available below' : 'To be shared')
            : (item.location || 'To be shared')
    );

    card.append(head, meta);

    if (item.notes) {
        const notes = document.createElement('p');
        notes.className = 'cc-interview-notes';
        notes.textContent = item.notes;
        card.append(notes);
    }

    if (item.meetingLink && /^https?:\/\//i.test(item.meetingLink)) {
        const link = document.createElement('a');
        link.href = item.meetingLink;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'secondary-button cc-btn-sm';
        link.style.width = 'fit-content';
        link.textContent = 'Open Meeting Link ↗';
        card.append(link);
    }

    return card;
}

function renderStudentInterviews() {
    const upcomingEl = elements.studentInterviewsUpcomingList;
    const completedEl = elements.studentInterviewsCompletedList;
    if (!upcomingEl || !completedEl) return;

    const upcoming = studentInterviews.filter(isInterviewUpcoming);
    const completed = studentInterviews.filter((iv) => !isInterviewUpcoming(iv));

    if (elements.studentInterviewsCount) {
        elements.studentInterviewsCount.textContent = `${upcoming.length} upcoming · ${completed.length} completed`;
    }

    if (upcoming.length === 0) {
        upcomingEl.replaceChildren(createEmptyStateElement(
            'No upcoming interviews scheduled',
            'When a company schedules an interview round, it will appear here with meeting details.'
        ));
    } else {
        const frag = document.createDocumentFragment();
        upcoming.forEach((iv) => frag.append(buildInterviewCard(iv)));
        upcomingEl.replaceChildren(frag);
    }

    if (completed.length === 0) {
        completedEl.replaceChildren(createEmptyStateElement(
            'No completed interviews yet',
            'Your past and completed interview rounds will be archived here.'
        ));
    } else {
        const frag = document.createDocumentFragment();
        completed.forEach((iv) => frag.append(buildInterviewCard(iv)));
        completedEl.replaceChildren(frag);
    }
}

async function loadStudentInterviews() {
    try {
        let res;
        try {
            res = await request('/api/students/interviews');
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                res = await request('/api/students/interviews/upcoming');
            } else {
                throw err;
            }
        }
        studentInterviews = res.data || [];
        studentInterviewsReady = true;
        renderStudentInterviews();
        renderStudentOverview();
    } catch (error) {
        studentInterviewsReady = true;
        renderStudentInterviews();
        renderStudentOverview();
        if (elements.studentInterviewsUpcomingList) {
            elements.studentInterviewsUpcomingList.replaceChildren(createEmptyStateElement(
                'Unable to load interviews',
                error.message
            ));
        }
    }
}

function renderStudentAnnouncements() {
    const container = elements.studentAnnouncementsList;
    if (!container) return;

    if (elements.studentAnnouncementsCount) {
        elements.studentAnnouncementsCount.textContent = `${studentAnnouncements.length} ${studentAnnouncements.length === 1 ? 'notice' : 'notices'}`;
    }

    if (studentAnnouncements.length === 0) {
        container.replaceChildren(createEmptyStateElement(
            'No announcements right now',
            'Placement cell announcements and deadlines will appear here.'
        ));
        return;
    }

    const frag = document.createDocumentFragment();
    for (const item of studentAnnouncements) {
        const card = document.createElement('article');
        const isStudentsOnly = item.audience === 'students';
        card.className = `cc-announcement-card${isStudentsOnly ? ' is-students-only' : ''}`;

        const head = document.createElement('div');
        head.className = 'cc-announcement-head';
        const title = document.createElement('h4');
        title.textContent = item.title;

        const meta = document.createElement('div');
        meta.className = 'cc-announcement-meta';
        if (item.audience) {
            const cat = document.createElement('span');
            cat.className = `cc-status-badge ${isStudentsOnly ? 'is-shortlisted' : 'is-submitted'}`;
            cat.textContent = isStudentsOnly ? 'Students Only' : 'All Campus';
            meta.append(cat);
        }
        const dateSpan = document.createElement('span');
        dateSpan.textContent = formatApplicationDateTime(item.publishedAt);
        meta.append(dateSpan);

        head.append(title, meta);

        const body = document.createElement('p');
        body.className = 'cc-announcement-body';
        body.textContent = item.message;

        card.append(head, body);
        frag.append(card);
    }
    container.replaceChildren(frag);
}

async function loadStudentAnnouncements() {
    try {
        const res = await request('/api/students/announcements');
        studentAnnouncements = res.data || [];
        studentAnnouncementsReady = true;
        renderStudentAnnouncements();
        renderStudentOverviewSummaries();
    } catch (error) {
        studentAnnouncementsReady = true;
        renderStudentOverviewSummaries();
        if (elements.studentAnnouncementsList) {
            elements.studentAnnouncementsList.replaceChildren(createEmptyStateElement(
                'Unable to load announcements',
                error.message
            ));
        }
    }
}

async function handleStudentApplication(jobOpeningId, button) {
    button.disabled = true;
    setStatus('Submitting your application…');

    try {
        const result = await request('/api/students/applications', {
            method: 'POST',
            body: { jobOpeningId },
            csrf: true
        });
        const status = (result.data && result.data.status) || 'submitted';
        const opportunity = studentOpportunities.find(
            (item) => String(item.jobOpeningId) === String(jobOpeningId)
        );
        if (opportunity) opportunity.application = result.data;
        button.textContent = `Applied — ${formatApplicationStatus(status)}`;
        renderStudentOpportunities();
        try {
            await loadStudentApplications();
            setStatus(result.message || 'Your application was submitted successfully.', 'success');
        } catch (refreshError) {
            if (await handleExpiredSession(refreshError)) {
                return;
            }
            setStatus(
                `Application submitted, but your status tracker could not be refreshed: ${refreshError.message}`,
                'error'
            );
        }
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }

        if (error instanceof ApiError && error.status === 409) {
            try {
                await Promise.all([
                    loadStudentPlacementDrives(),
                    loadStudentApplications()
                ]);
                setStatus(error.message, 'error');
            } catch (refreshError) {
                setStatus(`${error.message} Placement data could not be refreshed: ${refreshError.message}`, 'error');
            }
            return;
        }

        button.disabled = false;
        setStatus(error.message, 'error');
    }
}

async function loadProfile(message = '') {
    const result = await request('/api/students/me');
    showProfile(result.data.user);
    currentStudentProfile = result.data.profile;
    renderProfile(currentStudentProfile);
    renderStudentDashboard(currentStudentProfile);
    elements.profileForm.hidden = true;
    studentProfileSummary.hidden = false;
    if (elements.studentEditProfileBtn) elements.studentEditProfileBtn.hidden = false;
    studentOpportunities = [];
    studentApplications = [];
    studentInterviews = [];
    studentAnnouncements = [];
    studentOpportunitiesReady = false;
    studentApplicationsReady = false;
    studentInterviewsReady = false;
    studentAnnouncementsReady = false;
    elements.studentOpportunityFilters.reset();
    if (elements.studentAppSearch) elements.studentAppSearch.value = '';
    if (elements.studentAppStatusFilter) elements.studentAppStatusFilter.value = '';
    setStudentOverviewState('Loading your placement overview…');

    const results = await Promise.allSettled([
        loadStudentPlacementDrives(),
        loadStudentApplications(),
        loadStudentInterviews(),
        loadStudentAnnouncements()
    ]);
    const coreFailures = results.slice(0, 2).filter((r) => r.status === 'rejected');
    for (const failure of results.filter((r) => r.status === 'rejected')) {
        if (await handleExpiredSession(failure.reason)) return;
    }
    if (coreFailures.length > 0) {
        setStudentOverviewState(
            'Placement progress is unavailable because some dashboard data could not be loaded.',
            'error'
        );
        setStatus(`Some student dashboard sections could not be loaded: ${coreFailures.map(
            (failure) => failure.reason.message
        ).join(' ')}`, 'error');
        return;
    }
    renderStudentOverview();
    setStatus(message);
}

function showCompanyView(user) {
    elements.pageShell.classList.remove('is-landing');
    elements.pageShell.classList.add('is-auth');
    elements.authView.hidden = true;
    elements.profileView.hidden = true;
    elements.studentPlacementView.hidden = true;
    elements.companyView.hidden = false;
    elements.companyPlacementDrivesSection.hidden = true;
    elements.companyApplicationsSection.hidden = true;
    elements.adminView.hidden = true;
    elements.headerCaption.textContent = 'COMPANY PARTNER PORTAL';
    elements.companyEmail.textContent = `Account email: ${user.email}`;
}

function showAdminView(user) {
    elements.pageShell.classList.remove('is-landing');
    elements.pageShell.classList.add('is-auth');
    elements.authView.hidden = true;
    elements.profileView.hidden = true;
    elements.studentPlacementView.hidden = true;
    elements.companyView.hidden = true;
    elements.adminView.hidden = false;
    elements.headerCaption.textContent = 'ADMIN DASHBOARD';
    elements.adminWelcome.textContent = `Welcome, ${user.email}`;
}

function createAnalyticsMessage(className, text) {
    const message = document.createElement('p');
    message.className = className;
    message.textContent = text;
    return message;
}

function setAdminAnalyticsLoading() {
    elements.adminAnalyticsState.className = 'analytics-state';
    elements.adminAnalyticsState.textContent = 'Loading live analytics…';
    for (const container of [
        elements.adminOverviewCards,
        elements.applicationStatusChart,
        elements.departmentStatisticsChart,
        elements.companyStatisticsChart,
        elements.recentApplicationsTable,
        elements.upcomingInterviewsTable
    ]) {
        container.setAttribute('aria-busy', 'true');
        container.replaceChildren(
            createAnalyticsMessage('analytics-loading', 'Loading analytics…')
        );
    }
}

function setAdminAnalyticsError(error) {
    const message = error.message || 'Unable to load analytics.';
    elements.adminAnalyticsState.className = 'analytics-state is-error';
    elements.adminAnalyticsState.textContent = `Analytics could not be loaded: ${message}`;
    for (const container of [
        elements.adminOverviewCards,
        elements.applicationStatusChart,
        elements.departmentStatisticsChart,
        elements.companyStatisticsChart,
        elements.recentApplicationsTable,
        elements.upcomingInterviewsTable
    ]) {
        container.setAttribute('aria-busy', 'false');
        container.replaceChildren(createAnalyticsMessage('analytics-error', message));
    }
}

function formatAnalyticsCount(value) {
    const count = Number(value);
    if (!Number.isSafeInteger(count) || count < 0) {
        return 'Unavailable';
    }
    return new Intl.NumberFormat().format(count);
}

function renderAdminOverview(overview) {
    const cards = [
        ['Total students', overview.totalStudents],
        ['Companies', overview.totalCompanies],
        ['Placement drives', overview.totalPlacementDrives],
        ['Applications', overview.totalApplications],
        ['Selected students', overview.selectedStudents],
        ['Scheduled interviews', overview.scheduledInterviews]
    ];
    const fragment = document.createDocumentFragment();

    for (const [label, value] of cards) {
        const card = document.createElement('article');
        card.className = 'admin-overview-card';
        const title = document.createElement('span');
        title.textContent = label;
        const count = document.createElement('strong');
        count.textContent = formatAnalyticsCount(value);
        card.append(title, count);
        fragment.append(card);
    }

    elements.adminOverviewCards.replaceChildren(fragment);
}

function appendAnalyticsLegend(container, items) {
    const legend = document.createElement('div');
    legend.className = 'analytics-chart-legend';
    for (const item of items) {
        const entry = document.createElement('span');
        entry.className = 'analytics-legend-item';
        const dot = document.createElement('span');
        dot.className = `analytics-legend-dot${item.selected ? ' is-selected' : ''}`;
        dot.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = item.label;
        entry.append(dot, label);
        legend.append(entry);
    }
    container.append(legend);
}

function renderApplicationStatusChart(statusCounts, totalApplications) {
    const statuses = [
        ['submitted', 'Submitted'],
        ['under_review', 'Under review'],
        ['shortlisted', 'Shortlisted'],
        ['interview', 'Interview'],
        ['selected', 'Selected'],
        ['rejected', 'Rejected'],
        ['withdrawn', 'Withdrawn']
    ];
    if (totalApplications === 0) {
        elements.applicationStatusChart.replaceChildren(
            createAnalyticsMessage('analytics-empty', 'No applications have been submitted yet.')
        );
        return;
    }

    const fragment = document.createDocumentFragment();
    for (const [status, label] of statuses) {
        const count = Number(statusCounts[status]) || 0;
        const row = document.createElement('div');
        row.className = 'analytics-row';
        const heading = document.createElement('div');
        heading.className = 'analytics-row-heading';
        const name = document.createElement('strong');
        name.textContent = label;
        const value = document.createElement('span');
        value.className = 'analytics-row-value';
        value.textContent = formatAnalyticsCount(count);
        heading.append(name, value);

        const track = document.createElement('div');
        track.className = 'analytics-bar-track';
        track.setAttribute('role', 'meter');
        track.setAttribute('aria-label', `${label}: ${count} of ${totalApplications} applications`);
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', String(totalApplications));
        track.setAttribute('aria-valuenow', String(count));
        const fill = document.createElement('span');
        fill.className = `analytics-bar-fill is-${status}`;
        fill.style.width = `${Math.min(count / totalApplications * 100, 100)}%`;
        track.append(fill);
        row.append(heading, track);
        fragment.append(row);
    }
    elements.applicationStatusChart.replaceChildren(fragment);
}

function createComparisonRow({
    name,
    value,
    maximum,
    selected,
    totalLabel,
    selectedLabel,
    accessibleLabel
}) {
    const row = document.createElement('div');
    row.className = 'analytics-row';
    const heading = document.createElement('div');
    heading.className = 'analytics-row-heading';
    const title = document.createElement('strong');
    title.textContent = name;
    const valueLabel = document.createElement('span');
    valueLabel.className = 'analytics-row-value';
    valueLabel.textContent = `${formatAnalyticsCount(selected)} ${selectedLabel} / ${formatAnalyticsCount(value)} ${totalLabel}`;
    heading.append(title, valueLabel);

    const track = document.createElement('div');
    track.className = 'analytics-bar-track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', accessibleLabel);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(Math.max(maximum, 1)));
    track.setAttribute('aria-valuenow', String(selected));
    const totalBar = document.createElement('span');
    totalBar.className = 'analytics-bar-total';
    totalBar.style.width = `${maximum === 0 ? 0 : Math.min(value / maximum * 100, 100)}%`;
    const selectedBar = document.createElement('span');
    selectedBar.className = 'analytics-bar-selected';
    selectedBar.style.width = `${value === 0 ? 0 : Math.min(selected / value * 100, 100)}%`;
    totalBar.append(selectedBar);
    track.append(totalBar);
    row.append(heading, track);
    return row;
}

function renderDepartmentStatistics(statistics) {
    elements.departmentStatisticsChart.replaceChildren();
    if (statistics.length === 0) {
        elements.departmentStatisticsChart.append(
            createAnalyticsMessage('analytics-empty', 'No department reference data is available.')
        );
        return;
    }

    const maximum = Math.max(0, ...statistics.map((item) => Number(item.totalStudents) || 0));
    const fragment = document.createDocumentFragment();
    for (const item of statistics) {
        fragment.append(createComparisonRow({
            name: item.name,
            value: Number(item.totalStudents) || 0,
            maximum,
            selected: Number(item.selectedStudents) || 0,
            totalLabel: 'students',
            selectedLabel: 'selected',
            accessibleLabel: `${item.name}: ${item.selectedStudents} selected of ${item.totalStudents} students`
        }));
    }
    elements.departmentStatisticsChart.append(fragment);
    appendAnalyticsLegend(elements.departmentStatisticsChart, [
        { label: 'Department students' },
        { label: 'Selected students', selected: true }
    ]);
}

function renderCompanyStatistics(statistics) {
    elements.companyStatisticsChart.replaceChildren();
    if (statistics.length === 0) {
        elements.companyStatisticsChart.append(
            createAnalyticsMessage('analytics-empty', 'No company profiles or applicant data are available.')
        );
        return;
    }

    const maximum = Math.max(0, ...statistics.map((item) => Number(item.applicantCount) || 0));
    const fragment = document.createDocumentFragment();
    for (const item of statistics) {
        fragment.append(createComparisonRow({
            name: item.name,
            value: Number(item.applicantCount) || 0,
            maximum,
            selected: Number(item.selectedStudents) || 0,
            totalLabel: 'applicants',
            selectedLabel: 'selected',
            accessibleLabel: `${item.name}: ${item.selectedStudents} selected of ${item.applicantCount} applicants`
        }));
    }
    elements.companyStatisticsChart.append(fragment);
    appendAnalyticsLegend(elements.companyStatisticsChart, [
        { label: 'Unique applicants' },
        { label: 'Selected students', selected: true }
    ]);
}

function formatAnalyticsDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) {
        return 'Date unavailable';
    }
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(date);
}

function createAnalyticsTable(container, columns, rows, emptyMessage) {
    container.replaceChildren();
    if (rows.length === 0) {
        container.append(createAnalyticsMessage('analytics-empty', emptyMessage));
        return;
    }

    const table = document.createElement('table');
    table.className = 'analytics-table';
    const head = document.createElement('thead');
    const headerRow = document.createElement('tr');
    for (const column of columns) {
        const heading = document.createElement('th');
        heading.scope = 'col';
        heading.textContent = column.label;
        headerRow.append(heading);
    }
    head.append(headerRow);

    const body = document.createElement('tbody');
    for (const row of rows) {
        const tableRow = document.createElement('tr');
        for (const column of columns) {
            const cell = document.createElement('td');
            const value = column.render ? column.render(row) : row[column.key];
            if (value instanceof Node) {
                cell.append(value);
            } else {
                cell.textContent = value === null || value === undefined ? '—' : String(value);
            }
            tableRow.append(cell);
        }
        body.append(tableRow);
    }
    table.append(head, body);
    container.append(table);
}

function createApplicationStudentCell(application) {
    const cell = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = application.studentName;
    const email = document.createElement('small');
    email.textContent = application.studentEmail;
    cell.append(name, email);
    return cell;
}

function createApplicationStatusBadge(status) {
    const badge = document.createElement('span');
    badge.className = `analytics-status is-${status}`;
    badge.textContent = status.replace(/_/g, ' ');
    return badge;
}

function renderRecentApplications(applications) {
    createAnalyticsTable(
        elements.recentApplicationsTable,
        [
            { label: 'Student', render: createApplicationStudentCell },
            { label: 'Job role', key: 'jobRole' },
            { label: 'Company', key: 'companyName' },
            { label: 'Status', render: (application) => createApplicationStatusBadge(application.status) },
            { label: 'Applied', render: (application) => formatAnalyticsDate(application.appliedAt) }
        ],
        applications,
        'No applications have been submitted yet.'
    );
}

function renderUpcomingInterviews(interviews) {
    createAnalyticsTable(
        elements.upcomingInterviewsTable,
        [
            { label: 'Student', key: 'studentName' },
            { label: 'Job role', key: 'jobRole' },
            { label: 'Company', key: 'companyName' },
            { label: 'Scheduled', render: (interview) => formatAnalyticsDate(interview.scheduledAt) },
            { label: 'Mode', render: (interview) => interview.interviewMode.replace(/_/g, ' ') },
            {
                label: 'Location / link',
                render: (interview) => interview.location || interview.meetingLink || 'Not provided'
            }
        ],
        interviews,
        'There are no upcoming interviews scheduled.'
    );
}

function renderAdminAnalytics(data) {
    if (
        !data
        || !data.overview
        || !data.applicationStatuses
        || !Array.isArray(data.departmentStatistics)
        || !Array.isArray(data.companyStatistics)
        || !Array.isArray(data.recentApplications)
        || !Array.isArray(data.upcomingInterviews)
    ) {
        throw new Error('The server returned incomplete analytics data.');
    }

    renderAdminOverview(data.overview);
    renderApplicationStatusChart(
        data.applicationStatuses,
        Number(data.overview.totalApplications) || 0
    );
    renderDepartmentStatistics(data.departmentStatistics);
    renderCompanyStatistics(data.companyStatistics);
    renderRecentApplications(data.recentApplications);
    renderUpcomingInterviews(data.upcomingInterviews);
    elements.adminAnalyticsState.className = 'analytics-state';
    elements.adminAnalyticsState.textContent = 'Analytics loaded from the live database.';
    for (const container of [
        elements.adminOverviewCards,
        elements.applicationStatusChart,
        elements.departmentStatisticsChart,
        elements.companyStatisticsChart,
        elements.recentApplicationsTable,
        elements.upcomingInterviewsTable
    ]) {
        container.setAttribute('aria-busy', 'false');
    }
}

async function loadAdminAnalytics() {
    elements.adminAnalyticsRefresh.disabled = true;
    setAdminAnalyticsLoading();
    try {
        const result = await request('/api/admin/analytics');
        renderAdminAnalytics(result.data);
    } catch (error) {
        setAdminAnalyticsError(error);
        throw error;
    } finally {
        elements.adminAnalyticsRefresh.disabled = false;
    }
}

async function refreshAdminAnalytics() {
    try {
        await loadAdminAnalytics();
        setStatus('Analytics refreshed.', 'success');
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    }
}

function renderPlacementCompanyOptions() {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select a company';
    elements.placementDriveCompany.replaceChildren(placeholder);

    for (const company of placementCompanies) {
        const option = document.createElement('option');
        option.value = String(company.id);
        option.textContent = company.name;
        elements.placementDriveCompany.append(option);
    }

    elements.placementDriveCompanyHint.hidden = placementCompanies.length > 0;
    elements.placementDriveSubmit.disabled = placementCompanies.length === 0;
}

function setPlacementDriveFormMode(mode) {
    const isEditing = mode === 'edit';
    editingPlacementDriveId = isEditing ? editingPlacementDriveId : null;
    elements.placementDriveSubmit.firstChild.textContent = isEditing
        ? 'Save placement drive '
        : 'Create placement drive ';
    elements.placementDriveCancel.hidden = !isEditing;
}

function confirmPlacementDriveDeletion(drive, trigger) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'cc-modal-overlay';
        overlay.innerHTML = `
            <section class="cc-modal-card cc-drive-delete-modal" role="dialog" aria-modal="true"
                aria-labelledby="cc-drive-delete-title" aria-describedby="cc-drive-delete-warning">
                <div class="cc-modal-head">
                    <div>
                        <p class="eyebrow">PLACEMENT DRIVE</p>
                        <h3 id="cc-drive-delete-title">Delete placement drive?</h3>
                    </div>
                    <button type="button" class="cc-modal-close" aria-label="Close">×</button>
                </div>
                <p class="cc-drive-delete-name"></p>
                <p class="cc-drive-delete-warning" id="cc-drive-delete-warning">
                    Related applications, application history, and interview schedules will also be deleted.
                    This action cannot be undone.
                </p>
                <div class="cc-drive-delete-actions">
                    <button type="button" class="secondary-button cc-drive-delete-cancel">Cancel</button>
                    <button type="button" class="danger-button cc-drive-delete-confirm">Delete drive</button>
                </div>
            </section>
        `;
        overlay.querySelector('.cc-drive-delete-name').textContent = `${drive.title} · ${drive.companyName}`;
        document.body.append(overlay);

        const finish = (confirmed) => {
            document.removeEventListener('keydown', handleKeydown);
            overlay.remove();
            trigger.focus();
            resolve(confirmed);
        };
        const handleKeydown = (event) => {
            if (event.key === 'Escape') {
                finish(false);
            }
        };

        overlay.querySelector('.cc-drive-delete-cancel').addEventListener('click', () => finish(false));
        overlay.querySelector('.cc-modal-close').addEventListener('click', () => finish(false));
        overlay.querySelector('.cc-drive-delete-confirm').addEventListener('click', () => finish(true));
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) finish(false);
        });
        document.addEventListener('keydown', handleKeydown);
        overlay.querySelector('.cc-drive-delete-confirm').focus();
    });
}

function renderPlacementDrives() {
    elements.placementDriveList.replaceChildren();

    if (placementDrives.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'placement-drive-empty';
        empty.textContent = 'No placement drives have been created yet.';
        elements.placementDriveList.append(empty);
        return;
    }

    for (const drive of placementDrives) {
        const card = document.createElement('article');
        card.className = 'placement-drive-card';

        const heading = document.createElement('div');
        heading.className = 'placement-drive-card-heading';
        const title = document.createElement('h4');
        title.textContent = drive.title;
        const status = document.createElement('span');
        status.className = `placement-drive-status is-${drive.status}`;
        status.textContent = drive.status;
        heading.append(title, status);

        const company = document.createElement('p');
        company.className = 'placement-drive-company';
        company.textContent = drive.companyName;

        const details = document.createElement('dl');
        details.className = 'placement-drive-details';
        const jobs = Array.isArray(drive.jobOpenings) ? drive.jobOpenings : [];
        const displayFields = [
            ['Application deadline', drive.applicationDeadline
                ? drive.applicationDeadline.replace('T', ' ')
                : 'Not set']
        ];
        for (const [label, value] of displayFields) {
            const row = document.createElement('div');
            const term = document.createElement('dt');
            term.textContent = label;
            const description = document.createElement('dd');
            description.textContent = value;
            row.append(term, description);
            details.append(row);
        }

        for (const job of jobs) {
            const jobRows = [
                ['Job role', job.title],
                ['Employment type', job.employmentType.replace('_', ' ')],
                ['Minimum CGPA', job.minimumCgpa === null ? 'Not set' : String(job.minimumCgpa)],
                ['Package', job.salaryPackage || 'Not provided']
            ];
            for (const [label, value] of jobRows) {
                const row = document.createElement('div');
                const term = document.createElement('dt');
                term.textContent = label;
                const description = document.createElement('dd');
                description.textContent = value;
                row.append(term, description);
                details.append(row);
            }
        }

        if (drive.description) {
            const description = document.createElement('p');
            description.className = 'placement-drive-description';
            description.textContent = drive.description;
            card.append(heading, company, details, description);
        } else {
            card.append(heading, company, details);
        }

        const actions = document.createElement('div');
        actions.className = 'placement-drive-actions';
        const editButton = document.createElement('button');
        editButton.className = 'secondary-button';
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.disabled = jobs.length > 1;
        editButton.title = jobs.length > 1
            ? 'This drive has multiple roles and cannot be edited as a single-role drive'
            : '';
        editButton.addEventListener('click', () => beginPlacementDriveEdit(drive));

        const deleteButton = document.createElement('button');
        deleteButton.className = 'danger-button';
        deleteButton.type = 'button';
        deleteButton.classList.add('placement-drive-delete-button');
        deleteButton.setAttribute('aria-label', `Delete ${drive.title}`);
        deleteButton.innerHTML = '<svg class="placement-drive-delete-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg><span>Delete</span>';
        deleteButton.addEventListener('click', () => handlePlacementDriveDelete(drive, deleteButton));
        actions.append(editButton, deleteButton);
        card.append(actions);
        elements.placementDriveList.append(card);
    }
}

async function loadPlacementDriveData() {
    const [companyResult, driveResult] = await Promise.all([
        request('/api/companies'),
        request('/api/placement-drives')
    ]);
    placementCompanies = companyResult.data;
    placementDrives = driveResult.data;
    renderPlacementCompanyOptions();
    renderPlacementDrives();
}

function beginPlacementDriveEdit(drive) {
    const job = drive.jobOpenings[0] || {};
    editingPlacementDriveId = drive.id;
    const form = elements.placementDriveForm.elements;
    form.companyId.value = drive.companyId;
    form.status.value = drive.status || 'draft';
    form.jobRole.value = job.title || drive.title;
    form.employmentType.value = job.employmentType || '';
    form.description.value = job.description || drive.description || '';
    form.minimumCgpa.value = job.minimumCgpa ?? '';
    form.applicationDeadline.value = drive.applicationDeadline
        ? drive.applicationDeadline.slice(0, 16)
        : '';
    form.salaryPackage.value = job.salaryPackage || '';
    setPlacementDriveFormMode('edit');
    elements.placementDriveForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelPlacementDriveEdit() {
    editingPlacementDriveId = null;
    elements.placementDriveForm.reset();
    setPlacementDriveFormMode('create');
    setStatus('');
}

async function handlePlacementDriveSave(event) {
    event.preventDefault();
    const formData = new FormData(elements.placementDriveForm);
    const isEditing = editingPlacementDriveId !== null;
    elements.placementDriveSubmit.disabled = true;
    setStatus(isEditing ? 'Saving placement drive changes…' : 'Creating placement drive…');

    try {
        const result = await request(
            isEditing
                ? `/api/placement-drives/${encodeURIComponent(editingPlacementDriveId)}`
                : '/api/placement-drives',
            {
                method: isEditing ? 'PUT' : 'POST',
                csrf: true,
                body: {
                    companyId: formData.get('companyId'),
                    status: formData.get('status'),
                    jobRole: formData.get('jobRole'),
                    description: getOptionalText(formData.get('description')),
                    employmentType: formData.get('employmentType'),
                    minimumCgpa: Number(formData.get('minimumCgpa')),
                    applicationDeadline: formData.get('applicationDeadline'),
                    salaryPackage: getOptionalText(formData.get('salaryPackage'))
                }
            }
        );
        editingPlacementDriveId = null;
        elements.placementDriveForm.reset();
        setPlacementDriveFormMode('create');
        try {
            await loadPlacementDriveData();
            setStatus(result.message || 'Placement drive saved.', 'success');
        } catch (refreshError) {
            setStatus(`Placement drive saved, but the list could not be refreshed: ${refreshError.message}`, 'error');
        }
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        elements.placementDriveSubmit.disabled = placementCompanies.length === 0;
    }
}

async function handlePlacementDriveDelete(drive, button) {
    if (!await confirmPlacementDriveDeletion(drive, button)) {
        return;
    }

    button.disabled = true;
    let deleted = false;
    try {
        const result = await request(
            `/api/placement-drives/${encodeURIComponent(drive.id)}`,
            { method: 'DELETE', csrf: true }
        );
        deleted = true;
        await Promise.all([loadPlacementDriveData(), loadAdminAnalytics()]);
        showToast(result.message || 'Placement drive deleted.', 'success');
    } catch (error) {
        if (!deleted && await handleExpiredSession(error)) {
            return;
        }
        showToast(
            deleted
                ? `Placement drive deleted, but dashboard refresh failed: ${error.message}`
                : error.message,
            'error'
        );
    } finally {
        button.disabled = false;
    }
}

function renderCompanyDetails(company) {
    elements.companyDetailName.textContent = company.name;
    elements.companyDetailIndustry.textContent = company.industry || 'Industry not provided';
    elements.companyDetailWebsite.textContent = company.website || 'Not provided';
    elements.companyDetailContactEmail.textContent = company.contactEmail || 'Not provided';
    elements.companyDetailContactPhone.textContent = company.contactPhone || 'Not provided';
    elements.companyDetailDescription.textContent = company.description || 'No description provided.';
}

function setCompanyAppFeedback(message, type = 'info') {
    const el = document.querySelector('#company-app-feedback');
    if (!el) return;
    if (!message) {
        el.hidden = true;
        el.textContent = '';
        el.className = 'cc-ats-feedback';
        return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = `cc-ats-feedback is-${type}`;
}

let companyApplicationsCache = [];
let companyAppFiltersBound = false;

function getFilteredCompanyApplications() {
    const searchInput = document.querySelector('#company-app-search');
    const statusSelect = document.querySelector('#company-app-status-filter');
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const statusFilter = (statusSelect ? statusSelect.value : '').trim().toLowerCase();

    return companyApplicationsCache.filter((application) => {
        const currentStatus = String(application.status || '').toLowerCase();
        if (statusFilter && currentStatus !== statusFilter) {
            return false;
        }
        if (!query) {
            return true;
        }
        const haystack = [
            application.studentName,
            application.firstName,
            application.lastName,
            application.studentEmail,
            application.departmentName,
            application.jobRole
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        return haystack.includes(query);
    });
}

function updateCompanyAppSummary(visibleCount, totalCount) {
    const summaryEl = document.querySelector('#company-app-summary');
    if (!summaryEl) return;
    const statusSelect = document.querySelector('#company-app-status-filter');
    const searchInput = document.querySelector('#company-app-search');
    const statusVal = statusSelect ? statusSelect.value : '';
    const searchVal = searchInput ? searchInput.value.trim() : '';

    if (totalCount === 0) {
        summaryEl.textContent = '0 applications received';
        return;
    }

    const parts = [`Showing ${visibleCount} of ${totalCount} applications`];
    if (statusVal) {
        parts.push(`Status: ${formatApplicationStatus(statusVal)}`);
    }
    if (searchVal) {
        parts.push(`Search: "${searchVal}"`);
    }
    summaryEl.textContent = parts.join(' • ');
}

function clearCompanyApplicationFilters() {
    const searchInput = document.querySelector('#company-app-search');
    const statusSelect = document.querySelector('#company-app-status-filter');
    if (searchInput) searchInput.value = '';
    if (statusSelect) statusSelect.value = '';
    renderCompanyApplicationsFiltered();
}

function bindCompanyApplicationFilters() {
    if (companyAppFiltersBound) return;
    const searchInput = document.querySelector('#company-app-search');
    const statusSelect = document.querySelector('#company-app-status-filter');
    const clearBtn = document.querySelector('#company-app-clear-filters');
    if (!searchInput || !statusSelect || !clearBtn) return;

    companyAppFiltersBound = true;
    searchInput.addEventListener('input', () => renderCompanyApplicationsFiltered());
    statusSelect.addEventListener('change', () => renderCompanyApplicationsFiltered());
    clearBtn.addEventListener('click', () => clearCompanyApplicationFilters());
}

function renderCompanyApplicationsFiltered() {
    bindCompanyApplicationFilters();
    const container = elements.companyApplicationsList;
    container.replaceChildren();

    const totalCount = companyApplicationsCache.length;
    if (totalCount === 0) {
        updateCompanyAppSummary(0, 0);
        const empty = document.createElement('div');
        empty.className = 'cc-ats-empty';
        const title = document.createElement('p');
        title.className = 'cc-ats-empty-title';
        title.textContent = 'No student applications yet';
        const desc = document.createElement('p');
        desc.className = 'cc-ats-empty-desc';
        desc.textContent = 'Applications submitted to your placement drives will appear here.';
        empty.append(title, desc);
        container.append(empty);
        return;
    }

    const filtered = getFilteredCompanyApplications();
    updateCompanyAppSummary(filtered.length, totalCount);

    if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cc-ats-empty';
        const title = document.createElement('p');
        title.className = 'cc-ats-empty-title';
        title.textContent = 'No candidates match your filters.';
        const desc = document.createElement('p');
        desc.className = 'cc-ats-empty-desc';
        desc.textContent = 'Try adjusting your search query or selecting a different status.';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'secondary-button';
        clearBtn.textContent = 'Clear Filters';
        clearBtn.addEventListener('click', () => clearCompanyApplicationFilters());
        empty.append(title, desc, clearBtn);
        container.append(empty);
        return;
    }

    const table = document.createElement('table');
    table.className = 'cc-ats-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const colLabel of ['Student', 'Department', 'CGPA', 'Job Role', 'Applied Date', 'Application Status', 'Actions']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = colLabel;
        headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const application of filtered) {
        const row = document.createElement('tr');
        row.dataset.applicationId = String(application.id);
        row.dataset.status = String(application.status || '');

        // 1. Student (name + muted email)
        const studentTd = document.createElement('td');
        studentTd.className = 'cc-ats-student-cell';
        const studentName = document.createElement('span');
        studentName.className = 'cc-ats-student-name';
        studentName.textContent = application.studentName || 'Student';
        const studentEmail = document.createElement('span');
        studentEmail.className = 'cc-ats-student-email';
        studentEmail.textContent = application.studentEmail || '';
        studentTd.append(studentName);
        if (application.studentEmail) studentTd.append(studentEmail);

        // 2. Department
        const deptTd = document.createElement('td');
        deptTd.textContent = application.departmentName || '—';

        // 3. CGPA
        const cgpaTd = document.createElement('td');
        cgpaTd.className = 'cc-ats-cgpa';
        cgpaTd.textContent = application.cgpa !== null && application.cgpa !== undefined && application.cgpa !== ''
            ? String(application.cgpa)
            : '—';

        // 4. Job Role
        const roleTd = document.createElement('td');
        roleTd.className = 'cc-ats-role';
        roleTd.textContent = application.jobRole || '—';

        // 5. Applied Date
        const dateTd = document.createElement('td');
        dateTd.className = 'cc-ats-date';
        dateTd.textContent = application.appliedAt ? formatApplicationDate(application.appliedAt) : '—';

        // 6. Status Badge
        const statusTd = document.createElement('td');
        const statusBadge = document.createElement('span');
        statusBadge.className = `cc-status-badge is-${application.status}`;
        statusBadge.textContent = formatApplicationStatus(application.status);
        statusTd.append(statusBadge);

        // 7. Actions (status dropdown + update button)
        const actionsTd = document.createElement('td');
        actionsTd.className = 'cc-ats-actions-cell';
        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'cc-ats-actions';
        const select = document.createElement('select');
        select.setAttribute('aria-label', `Application status for ${application.studentName || 'student'}`);
        for (const value of COMPANY_APPLICATION_STATUSES) {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = formatApplicationStatus(value);
            select.append(option);
        }
        select.value = application.status;

        const updateButton = document.createElement('button');
        updateButton.className = 'primary-button cc-ats-update-btn';
        updateButton.type = 'button';
        updateButton.textContent = 'Update';
        updateButton.setAttribute(
            'aria-label',
            `Update status for ${application.studentName || 'student'}`
        );
        updateButton.disabled = select.value === application.status;
        select.addEventListener('change', () => {
            updateButton.disabled = select.value === application.status;
        });
        updateButton.addEventListener('click', () => {
            handleCompanyApplicationStatusUpdate(application, select, updateButton, statusBadge);
        });
        actionsWrap.append(select, updateButton);
        actionsTd.append(actionsWrap);

        row.append(studentTd, deptTd, cgpaTd, roleTd, dateTd, statusTd, actionsTd);
        tbody.append(row);
    }

    table.append(thead, tbody);
    container.append(table);
}

function renderCompanyApplications(applications) {
    companyApplicationsCache = Array.isArray(applications) ? applications : [];
    setCompanyAppFeedback('');
    renderCompanyApplicationsFiltered();
}

function renderCompanyApplicationsError(message) {
    companyApplicationsCache = [];
    updateCompanyAppSummary(0, 0);
    elements.companyApplicationsList.replaceChildren();
    const error = document.createElement('div');
    error.className = 'cc-ats-empty is-error';
    const text = document.createElement('p');
    text.textContent = `Unable to load student applications: ${message}`;
    error.append(text);
    elements.companyApplicationsList.append(error);
}

async function loadCompanyApplications() {
    const result = await request('/api/companies/me/applications');
    renderCompanyApplications(result.data);
}

let companyDrivesCache = [];
let companyDriveUiBound = false;

function setCompanyDriveFeedback(message, type = 'info') {
    const el = document.querySelector('#company-drive-feedback');
    if (!el) return;
    if (!message) {
        el.hidden = true;
        el.textContent = '';
        el.className = 'cc-ats-feedback';
        return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = `cc-ats-feedback is-${type}`;
}

function formatApprovalStatusLabel(status) {
    const map = {
        pending_approval: 'Pending Approval',
        approved: 'Approved',
        rejected: 'Rejected'
    };
    return map[status] || 'Approved';
}

function formatEmploymentTypeLabel(type) {
    const map = {
        full_time: 'Full-time',
        internship: 'Internship',
        contract: 'Contract'
    };
    return map[type] || (type ? String(type).replace(/_/g, ' ') : '—');
}

function switchCompanyDriveTab(tab) {
    const approvedBtn = document.querySelector('#company-tab-approved');
    const submissionsBtn = document.querySelector('#company-tab-submissions');
    const approvedPanel = document.querySelector('#company-drives-approved-panel');
    const submissionsPanel = document.querySelector('#company-drives-submissions-panel');
    if (!approvedBtn || !submissionsBtn || !approvedPanel || !submissionsPanel) return;

    const showSubmissions = tab === 'submissions';
    approvedBtn.classList.toggle('is-active', !showSubmissions);
    approvedBtn.setAttribute('aria-selected', String(!showSubmissions));
    submissionsBtn.classList.toggle('is-active', showSubmissions);
    submissionsBtn.setAttribute('aria-selected', String(showSubmissions));
    approvedPanel.hidden = showSubmissions;
    submissionsPanel.hidden = !showSubmissions;
}

function ensureCompanyDriveModal() {
    let overlay = document.querySelector('#company-drive-modal');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'company-drive-modal';
    overlay.className = 'cc-modal-overlay';
    overlay.hidden = true;
    overlay.innerHTML = `
        <div class="cc-modal-card cc-modal-wide" role="dialog" aria-modal="true" aria-labelledby="company-drive-modal-title">
            <div class="cc-modal-head">
                <div>
                    <p class="eyebrow">PLACEMENT DRIVE SUBMISSION</p>
                    <h3 id="company-drive-modal-title">Create Placement Drive</h3>
                </div>
                <button type="button" class="cc-modal-close" id="company-drive-modal-close" aria-label="Close">×</button>
            </div>
            <p class="cc-modal-sub">Submitted drives start as <strong>Pending Approval</strong> and are only published to students after Admin review.</p>
            <form id="company-drive-submit-form" class="form-panel cc-drive-form" novalidate>
                <fieldset class="cc-form-section">
                    <legend>A. Basic Information</legend>
                    <div class="field-row">
                        <label class="field">
                            <span>Job Title <em class="cc-req">*</em></span>
                            <input name="jobRole" type="text" maxlength="200" required placeholder="e.g. Software Engineer">
                        </label>
                        <label class="field">
                            <span>Employment Type <em class="cc-req">*</em></span>
                            <select name="employmentType" required>
                                <option value="">Select type</option>
                                <option value="full_time">Full-time</option>
                                <option value="internship">Internship</option>
                                <option value="contract">Contract</option>
                            </select>
                        </label>
                    </div>
                    <label class="field">
                        <span>Job Description</span>
                        <textarea name="description" rows="3" maxlength="5000" placeholder="Key responsibilities, tech stack, and role expectations…"></textarea>
                    </label>
                </fieldset>

                <fieldset class="cc-form-section">
                    <legend>B. Job Details</legend>
                    <div class="field-row">
                        <label class="field">
                            <span>Job Location</span>
                            <input name="location" type="text" maxlength="200" placeholder="e.g. Bengaluru / Hybrid">
                        </label>
                        <label class="field">
                            <span>Salary / Package</span>
                            <input name="salaryPackage" type="text" maxlength="100" placeholder="e.g. 12 LPA">
                        </label>
                    </div>
                </fieldset>

                <fieldset class="cc-form-section">
                    <legend>C. Eligibility</legend>
                    <div class="field-row cc-field-row-3">
                        <label class="field">
                            <span>Minimum CGPA <em class="cc-req">*</em></span>
                            <input name="minimumCgpa" type="number" min="0" max="10" step="0.01" inputmode="decimal" required placeholder="e.g. 7.00">
                        </label>
                        <label class="field">
                            <span>Grad Year From</span>
                            <input name="graduationYearFrom" type="number" min="2000" max="2100" step="1" placeholder="e.g. 2026">
                        </label>
                        <label class="field">
                            <span>Grad Year To</span>
                            <input name="graduationYearTo" type="number" min="2000" max="2100" step="1" placeholder="e.g. 2027">
                        </label>
                    </div>
                </fieldset>

                <fieldset class="cc-form-section">
                    <legend>D. Application Details</legend>
                    <label class="field">
                        <span>Application Deadline <em class="cc-req">*</em></span>
                        <input name="applicationDeadline" type="datetime-local" required>
                    </label>
                </fieldset>

                <p id="company-drive-form-error" class="cc-ats-feedback is-error" role="alert" hidden></p>
                <div class="company-form-actions">
                    <button type="submit" class="primary-button" id="company-drive-submit-btn">Submit for Approval</button>
                    <button type="button" class="secondary-button" id="company-drive-cancel-btn">Cancel</button>
                </div>
            </form>
        </div>
    `;
    document.body.append(overlay);

    const form = overlay.querySelector('#company-drive-submit-form');
    const errEl = overlay.querySelector('#company-drive-form-error');
    const submitBtn = overlay.querySelector('#company-drive-submit-btn');
    let submitting = false;

    const closeModal = () => {
        if (submitting) return;
        overlay.hidden = true;
        errEl.hidden = true;
        errEl.textContent = '';
    };

    overlay.querySelector('#company-drive-modal-close').addEventListener('click', closeModal);
    overlay.querySelector('#company-drive-cancel-btn').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (submitting) return;
        errEl.hidden = true;
        errEl.textContent = '';

        const fd = new FormData(form);
        const jobRole = String(fd.get('jobRole') || '').trim();
        const employmentType = String(fd.get('employmentType') || '').trim();
        const description = String(fd.get('description') || '').trim();
        const location = String(fd.get('location') || '').trim();
        const salaryPackage = String(fd.get('salaryPackage') || '').trim();
        const minCgpaRaw = String(fd.get('minimumCgpa') || '').trim();
        const gradFromRaw = String(fd.get('graduationYearFrom') || '').trim();
        const gradToRaw = String(fd.get('graduationYearTo') || '').trim();
        const applicationDeadline = String(fd.get('applicationDeadline') || '').trim();

        const validationError = (() => {
            if (!jobRole) return 'Job title is required.';
            if (!['full_time', 'internship', 'contract'].includes(employmentType)) return 'Please select an employment type.';
            if (minCgpaRaw === '') return 'Minimum CGPA is required.';
            const minCgpa = Number(minCgpaRaw);
            if (!Number.isFinite(minCgpa) || minCgpa < 0 || minCgpa > 10) return 'Minimum CGPA must be between 0 and 10.';
            if (gradFromRaw && (!Number.isInteger(Number(gradFromRaw)) || Number(gradFromRaw) < 2000 || Number(gradFromRaw) > 2100)) {
                return 'Graduation year from must be between 2000 and 2100.';
            }
            if (gradToRaw && (!Number.isInteger(Number(gradToRaw)) || Number(gradToRaw) < 2000 || Number(gradToRaw) > 2100)) {
                return 'Graduation year to must be between 2000 and 2100.';
            }
            if (gradFromRaw && gradToRaw && Number(gradFromRaw) > Number(gradToRaw)) {
                return 'Graduation year from cannot be greater than graduation year to.';
            }
            if (!applicationDeadline) return 'Application deadline is required.';
            return null;
        })();

        if (validationError) {
            errEl.textContent = validationError;
            errEl.hidden = false;
            return;
        }

        submitting = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting…';

        try {
            const payload = {
                jobRole,
                employmentType,
                description: description || null,
                location: location || null,
                salaryPackage: salaryPackage || null,
                minimumCgpa: Number(minCgpaRaw),
                graduationYearFrom: gradFromRaw ? Number(gradFromRaw) : null,
                graduationYearTo: gradToRaw ? Number(gradToRaw) : null,
                applicationDeadline
            };

            const result = await request('/api/companies/me/placement-drives', {
                method: 'POST',
                csrf: true,
                body: payload
            });

            form.reset();
            submitting = false;
            overlay.hidden = true;
            setCompanyDriveFeedback(
                result.message || 'Placement drive submitted and is now Pending Approval. It will appear to students once approved by an Admin.',
                'success'
            );
            setStatus('Placement drive submitted for admin approval.', 'success');
            switchCompanyDriveTab('submissions');
            await loadCompanyPlacementDrives();
        } catch (error) {
            if (await handleExpiredSession(error)) {
                submitting = false;
                return;
            }
            errEl.textContent = error.message || 'Unable to submit placement drive.';
            errEl.hidden = false;
        } finally {
            submitting = false;
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit for Approval';
        }
    });

    return overlay;
}

function openCompanyDriveModal() {
    const overlay = ensureCompanyDriveModal();
    const deadlineInput = overlay.querySelector('input[name="applicationDeadline"]');
    if (deadlineInput && !deadlineInput.value) {
        const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        deadlineInput.value = `${nextWeek.getFullYear()}-${pad(nextWeek.getMonth() + 1)}-${pad(nextWeek.getDate())}T17:00`;
    }
    overlay.hidden = false;
}

function bindCompanyDriveControls() {
    if (companyDriveUiBound) return;
    const openBtn = document.querySelector('#company-open-drive-modal');
    const refreshBtn = document.querySelector('#company-refresh-drives-btn');
    const approvedTab = document.querySelector('#company-tab-approved');
    const submissionsTab = document.querySelector('#company-tab-submissions');
    if (!openBtn && !refreshBtn && !approvedTab) return;

    companyDriveUiBound = true;
    if (openBtn) openBtn.addEventListener('click', openCompanyDriveModal);
    if (approvedTab) approvedTab.addEventListener('click', () => switchCompanyDriveTab('approved'));
    if (submissionsTab) submissionsTab.addEventListener('click', () => switchCompanyDriveTab('submissions'));
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.disabled = true;
            try {
                await loadCompanyPlacementDrives();
                setCompanyDriveFeedback('Placement drives refreshed.', 'success');
            } catch (error) {
                renderCompanyPlacementDrivesError(error.message);
            } finally {
                refreshBtn.disabled = false;
            }
        });
    }
}

function renderCompanySubmissions(drives) {
    const container = document.querySelector('#company-submissions-list');
    if (!container) return;
    container.replaceChildren();

    if (drives.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cc-ats-empty';
        const title = document.createElement('p');
        title.className = 'cc-ats-empty-title';
        title.textContent = "You haven't submitted any placement drives yet.";
        const desc = document.createElement('p');
        desc.className = 'cc-ats-empty-desc';
        desc.textContent = 'Submit a new drive for Admin approval and track its review status here.';
        const cta = document.createElement('button');
        cta.type = 'button';
        cta.className = 'primary-button';
        cta.textContent = '+ Create Placement Drive';
        cta.addEventListener('click', openCompanyDriveModal);
        empty.append(title, desc, cta);
        container.append(empty);
        return;
    }

    const table = document.createElement('table');
    table.className = 'cc-ats-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const label of ['Job Title', 'Package', 'Location', 'Deadline', 'Submitted', 'Approval Status', 'Review Notes']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const drive of drives) {
        const approvalStatus = drive.approvalStatus || 'approved';
        const tr = document.createElement('tr');

        const titleTd = document.createElement('td');
        const titleSpan = document.createElement('span');
        titleSpan.className = 'cc-ats-student-name';
        titleSpan.textContent = drive.jobRole || drive.driveTitle || 'Placement Drive';
        titleTd.append(titleSpan);
        if (drive.employmentType) {
            const typeSpan = document.createElement('span');
            typeSpan.className = 'cc-ats-student-email';
            typeSpan.textContent = formatEmploymentTypeLabel(drive.employmentType);
            titleTd.append(typeSpan);
        }

        const pkgTd = document.createElement('td');
        pkgTd.textContent = drive.salaryPackage || '—';

        const locTd = document.createElement('td');
        locTd.textContent = drive.location || '—';

        const deadlineTd = document.createElement('td');
        deadlineTd.className = 'cc-ats-date';
        deadlineTd.textContent = drive.applicationDeadline
            ? formatApplicationDate(drive.applicationDeadline)
            : 'No deadline';

        const submittedTd = document.createElement('td');
        submittedTd.className = 'cc-ats-date';
        submittedTd.textContent = drive.submittedAt
            ? formatApplicationDate(drive.submittedAt)
            : '—';

        const statusTd = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `cc-approval-badge is-${approvalStatus}`;
        badge.textContent = formatApprovalStatusLabel(approvalStatus);
        statusTd.append(badge);

        const reviewTd = document.createElement('td');
        reviewTd.className = 'cc-review-cell';
        if (approvalStatus === 'rejected' && drive.rejectionReason) {
            const note = document.createElement('div');
            note.className = 'cc-rejection-note';
            note.textContent = drive.rejectionReason;
            reviewTd.append(note);
        } else if (drive.reviewedAt) {
            reviewTd.textContent = `Reviewed ${formatApplicationDate(drive.reviewedAt)}`;
        } else if (approvalStatus === 'pending_approval') {
            reviewTd.textContent = 'Awaiting Admin review';
        } else {
            reviewTd.textContent = '—';
        }

        tr.append(titleTd, pkgTd, locTd, deadlineTd, submittedTd, statusTd, reviewTd);
        tbody.append(tr);
    }

    table.append(thead, tbody);
    container.append(table);
}

function renderCompanyPlacementDrives(drives) {
    bindCompanyDriveControls();
    companyDrivesCache = Array.isArray(drives) ? drives : [];

    // Keep pending & rejected submissions strictly separate from Approved Drives
    const approvedDrives = companyDrivesCache.filter((drive) => {
        const approval = drive.approvalStatus || 'approved';
        return approval === 'approved';
    });

    const approvedCountEl = document.querySelector('#company-approved-count');
    const submissionsCountEl = document.querySelector('#company-submissions-count');
    if (approvedCountEl) approvedCountEl.textContent = String(approvedDrives.length);
    if (submissionsCountEl) submissionsCountEl.textContent = String(companyDrivesCache.length);

    elements.companyPlacementDrivesList.replaceChildren();

    if (approvedDrives.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cc-ats-empty';
        const title = document.createElement('p');
        title.className = 'cc-ats-empty-title';
        title.textContent = 'No approved placement drives yet.';
        const desc = document.createElement('p');
        desc.className = 'cc-ats-empty-desc';
        desc.textContent = 'Submitted drives appear under My Submissions until approved by an Admin.';
        empty.append(title, desc);
        elements.companyPlacementDrivesList.append(empty);
    } else {
        for (const drive of approvedDrives) {
            const card = document.createElement('article');
            card.className = 'placement-drive-card';

            const heading = document.createElement('div');
            heading.className = 'placement-drive-card-heading';
            const role = document.createElement('h4');
            role.textContent = drive.jobRole || drive.driveTitle;
            const status = document.createElement('span');
            status.className = `placement-drive-status is-${drive.status}`;
            status.textContent = drive.status;
            heading.append(role, status);

            const details = document.createElement('dl');
            details.className = 'placement-drive-details';
            window.ccAppendPlacementDetail(details, 'Minimum CGPA', drive.minimumCgpa);
            window.ccAppendPlacementDetail(details, 'Package', drive.salaryPackage);
            if (drive.location) {
                window.ccAppendPlacementDetail(details, 'Location', drive.location);
            }
            window.ccAppendPlacementDetail(details, 'Application deadline', drive.applicationDeadline
                ? drive.applicationDeadline.replace('T', ' ')
                : 'No deadline');

            const description = document.createElement('p');
            description.className = 'placement-drive-description';
            description.textContent = drive.description || 'No description provided.';
            card.append(heading, details, description);
            elements.companyPlacementDrivesList.append(card);
        }
    }

    renderCompanySubmissions(companyDrivesCache);
}

function renderCompanyPlacementDrivesError(message) {
    elements.companyPlacementDrivesList.replaceChildren();
    const error = document.createElement('p');
    error.className = 'placement-drive-empty';
    error.textContent = `Unable to load placement drives: ${message}`;
    elements.companyPlacementDrivesList.append(error);

    const subList = document.querySelector('#company-submissions-list');
    if (subList) {
        subList.replaceChildren();
        const subErr = document.createElement('p');
        subErr.className = 'placement-drive-empty';
        subErr.textContent = `Unable to load submissions: ${message}`;
        subList.append(subErr);
    }
}

async function loadCompanyPlacementDrives() {
    const result = await request('/api/companies/me/placement-drives');
    renderCompanyPlacementDrives(result.data);
}

async function loadCompanyDashboardSections() {
    const failedLoads = [];
    const sections = [
        [loadCompanyPlacementDrives, renderCompanyPlacementDrivesError],
        [loadCompanyApplications, renderCompanyApplicationsError]
    ];

    for (const [load, renderError] of sections) {
        try {
            await load();
        } catch (error) {
            if (await handleExpiredSession(error)) {
                return null;
            }
            renderError(error.message);
            failedLoads.push(error.message);
        }
    }

    return failedLoads;
}

async function handleCompanyApplicationStatusUpdate(application, select, button, statusBadge) {
    const status = select.value;
    const originalButtonText = button.textContent;
    select.disabled = true;
    button.disabled = true;
    button.textContent = 'Saving…';
    setStatus('Updating application status…');
    setCompanyAppFeedback('');

    try {
        const result = await request(
            `/api/companies/me/applications/${encodeURIComponent(application.id)}/status`,
            {
                method: 'PATCH',
                csrf: true,
                body: { status }
            }
        );
        application.status = result.data.status;
        const msg = `${application.studentName || 'Candidate'} updated to ${formatApplicationStatus(application.status)}.`;
        setStatus(result.message || msg, 'success');
        setCompanyAppFeedback(msg, 'success');
        renderCompanyApplicationsFiltered();
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        select.disabled = false;
        button.textContent = originalButtonText;
        button.disabled = select.value === application.status;
        setStatus(error.message, 'error');
        setCompanyAppFeedback(error.message, 'error');
    }
}

function renderCompanyForm(company = {}) {
    const form = elements.companyForm.elements;
    form.name.value = company.name || '';
    form.industry.value = company.industry || '';
    form.website.value = company.website || '';
    form.description.value = company.description || '';
    form.contactEmail.value = company.contactEmail || '';
    form.contactPhone.value = company.contactPhone || '';
}

function setCompanyMode(mode) {
    const hasProfile = currentCompany !== null;
    const isEditing = mode === 'edit';
    const isCreating = mode === 'create';

    elements.companyDetails.hidden = !hasProfile || isEditing;
    elements.companyCreateIntro.hidden = !isCreating;
    elements.companyForm.hidden = !isEditing && !isCreating;
    elements.companyEditButton.hidden = !hasProfile || isEditing;
    elements.companyDeleteButton.hidden = !hasProfile || isEditing;
    elements.companyCancelButton.hidden = !isEditing;
    elements.companySubmitButton.textContent = isCreating
        ? 'Create company profile'
        : 'Save company changes';

    if (isCreating) {
        elements.companyForm.reset();
    } else if (isEditing) {
        renderCompanyForm(currentCompany);
    }
}

async function loadCompanyProfile(user, message = '') {
    showCompanyView(user);

    try {
        const result = await request('/api/companies/me');
        currentCompany = result.data;
        renderCompanyDetails(currentCompany);
        setCompanyMode('view');
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            currentCompany = null;
            setCompanyMode('create');
            setStatus('Your company profile has not been created yet. Add your company details below.');
            return;
        }

        throw error;
    }

    elements.companyPlacementDrivesSection.hidden = false;
    elements.companyApplicationsSection.hidden = false;
    const failedLoads = await loadCompanyDashboardSections();
    if (failedLoads === null) {
        return;
    }
    setStatus(
        failedLoads.length === 0 ? message : `Some company information could not be loaded: ${failedLoads.join(' ')}`,
        failedLoads.length === 0 ? 'info' : 'error'
    );
}

async function showRoleDashboard(user, message = '') {
    if (user.role === 'student') {
        await loadProfile(message);
        return;
    }

    if (user.role === 'company') {
        await loadCompanyProfile(user, message);
        return;
    }

    if (user.role === 'admin') {
        showAdminView(user);
        const results = await Promise.allSettled([
            loadPlacementDriveData(),
            loadAdminAnalytics()
        ]);
        const failures = results
            .map((result, index) => result.status === 'rejected'
                ? {
                    area: index === 0 ? 'placement drives' : 'analytics',
                    error: result.reason
                }
                : null)
            .filter(Boolean);
        const sessionFailure = failures.find(
            (failure) => failure.error instanceof ApiError && failure.error.status === 401
        );
        if (sessionFailure && await handleExpiredSession(sessionFailure.error)) {
            return;
        }
        if (failures.length > 0) {
            setStatus(
                `Some admin dashboard data could not be loaded: ${failures
                    .map((failure) => `${failure.area}: ${failure.error.message}`)
                    .join(' ')}`,
                'error'
            );
        } else {
            setStatus(message);
        }
        return;
    }

    throw new Error('This account role does not have a dashboard in this portal.');
}

function getOptionalText(value) {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
}

function getOptionalNumber(value) {
    const trimmed = value.trim();
    return trimmed === '' ? null : Number(trimmed);
}

async function handleLogin(event) {
    event.preventDefault();
    const formData = new FormData(elements.loginForm);
    const submitButton = elements.loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setStatus('Signing you in…');

    try {
        const result = await request('/api/auth/login', {
            method: 'POST',
            csrf: true,
            body: {
                email: formData.get('email'),
                password: formData.get('password')
            }
        });
        csrfToken = result.data.csrfToken;
        elements.loginForm.reset();
        const actualRole = result.data.user.role;
        const loginMessage = selectedPortal !== actualRole
            ? `This account is registered as ${PORTAL_DETAILS[actualRole]?.mismatchLabel || actualRole}. Opening that portal.`
            : 'You are signed in.';
        await showRoleDashboard(result.data.user, loginMessage);
    } catch (error) {
        setStatus(error.message, 'error');
    } finally {
        submitButton.disabled = false;
    }
}

async function handleRegistration(event) {
    event.preventDefault();
    const formData = new FormData(elements.registerForm);
    const submitButton = elements.registerForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setStatus('Creating your student account…');

    try {
        const result = await request('/api/auth/register', {
            method: 'POST',
            csrf: true,
            body: {
                first_name: formData.get('first_name'),
                last_name: formData.get('last_name'),
                email: formData.get('email'),
                password: formData.get('password')
            }
        });
        elements.registerForm.reset();
        elements.loginEmail.value = result.data.email;
        setAuthMode('login');
        setStatus('Account created. Sign in to complete your profile.', 'success');
        elements.loginForm.querySelector('input[name="password"]').focus();
    } catch (error) {
        setStatus(error.message, 'error');
    } finally {
        submitButton.disabled = false;
    }
}

async function handleCompanyAccountCreate(event) {
    event.preventDefault();
    const formData = new FormData(elements.adminCompanyAccountForm);
    elements.adminCompanyAccountSubmit.disabled = true;
    setStatus('Creating company account…');

    try {
        const result = await request('/api/auth/company-accounts', {
            method: 'POST',
            csrf: true,
            body: {
                email: formData.get('email'),
                password: formData.get('password')
            }
        });
        elements.adminCompanyAccountForm.reset();
        setStatus(
            result.message || `Company account created for ${result.data.email}.`,
            'success'
        );
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        elements.adminCompanyAccountSubmit.disabled = false;
    }
}

async function handleProfileSave(event) {
    event.preventDefault();
    const formData = new FormData(elements.profileForm);
    const submitButton = elements.profileForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setStatus('Saving your profile…');

    try {
        const result = await request('/api/students/me', {
            method: 'PATCH',
            csrf: true,
            body: {
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                studentNumber: getOptionalText(formData.get('studentNumber')),
                phone: getOptionalText(formData.get('phone')),
                departmentId: getOptionalNumber(formData.get('departmentId')),
                degreeProgram: getOptionalText(formData.get('degreeProgram')),
                graduationYear: getOptionalNumber(formData.get('graduationYear')),
                cgpa: getOptionalNumber(formData.get('cgpa'))
            }
        });
        currentStudentProfile = result.data.profile;
        renderProfile(currentStudentProfile);
        renderStudentDashboard(currentStudentProfile);
        elements.profileForm.hidden = true;
        studentProfileSummary.hidden = false;
        if (elements.studentEditProfileBtn) elements.studentEditProfileBtn.hidden = false;
        try {
            await loadStudentPlacementDrives();
            setStatus('Your profile has been saved.', 'success');
        } catch (refreshError) {
            if (await handleExpiredSession(refreshError)) {
                return;
            }
            setStatus(`Profile saved, but placement information could not be refreshed: ${refreshError.message}`, 'error');
        }
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        submitButton.disabled = false;
    }
}

async function handleCompanySave(event) {
    event.preventDefault();
    const formData = new FormData(elements.companyForm);
    elements.companySubmitButton.disabled = true;
    setStatus(currentCompany ? 'Saving company changes…' : 'Creating company profile…');

    const body = {
        name: formData.get('name'),
        industry: getOptionalText(formData.get('industry')),
        website: getOptionalText(formData.get('website')),
        description: getOptionalText(formData.get('description')),
        contactEmail: getOptionalText(formData.get('contactEmail')),
        contactPhone: getOptionalText(formData.get('contactPhone'))
    };
    const isCreating = currentCompany === null;

    try {
        const result = await request(
            isCreating
                ? '/api/companies'
                : `/api/companies/${encodeURIComponent(currentCompany.id)}`,
            {
                method: isCreating ? 'POST' : 'PUT',
                csrf: true,
                body
            }
        );
        currentCompany = result.data;
        renderCompanyDetails(currentCompany);
        setCompanyMode('view');
        elements.companyPlacementDrivesSection.hidden = false;
        elements.companyApplicationsSection.hidden = false;
        const failedLoads = await loadCompanyDashboardSections();
        if (failedLoads === null) {
            return;
        }
        setStatus(
            failedLoads.length === 0
                ? (isCreating ? 'Company profile created.' : 'Company profile updated.')
                : `Company profile saved, but some information could not be loaded: ${failedLoads.join(' ')}`,
            failedLoads.length === 0 ? 'success' : 'error'
        );
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        elements.companySubmitButton.disabled = false;
    }
}

async function handleExpiredSession(error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
        return false;
    }

    csrfToken = null;
    currentCompany = null;
    currentStudentProfile = null;
    placementCompanies = [];
    placementDrives = [];
    editingPlacementDriveId = null;
    showAuth('login');
    try {
        await refreshCsrfToken();
        setStatus('Your session expired. Sign in again to continue.', 'error');
    } catch (tokenError) {
        setStatus(tokenError.message, 'error');
    }
    return true;
}

async function handleCompanyDelete() {
    if (!currentCompany) {
        return;
    }

    const companyId = currentCompany.id;
    const companyName = currentCompany.name;
    const confirmed = window.confirm(
        `Delete the profile for ${companyName}? This will not delete the company login account.`
    );
    if (!confirmed) {
        return;
    }

    elements.companyDeleteButton.disabled = true;
    setStatus('Deleting company profile…');

    try {
        await request(`/api/companies/${encodeURIComponent(companyId)}`, {
            method: 'DELETE',
            csrf: true
        });
        currentCompany = null;
        setCompanyMode('create');
        elements.companyPlacementDrivesSection.hidden = true;
        elements.companyApplicationsSection.hidden = true;
        setStatus('Company profile deleted.', 'success');
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        elements.companyDeleteButton.disabled = false;
    }
}

function cancelCompanyEdit() {
    if (currentCompany) {
        setCompanyMode('view');
    } else {
        setCompanyMode('create');
    }
    setStatus('');
}

async function handleLogout() {
    elements.logoutButton.disabled = true;
    elements.companyLogoutButton.disabled = true;
    elements.adminLogoutButton.disabled = true;
    setStatus('Signing you out…');

    try {
        await request('/api/auth/logout', {
            method: 'POST',
            csrf: true
        });
        csrfToken = null;
        currentCompany = null;
        currentStudentProfile = null;
        showAuth('portal');
        await refreshCsrfToken();
        setStatus('You have signed out.', 'success');
    } catch (error) {
        if (await handleExpiredSession(error)) {
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        elements.logoutButton.disabled = false;
        elements.companyLogoutButton.disabled = false;
        elements.adminLogoutButton.disabled = false;
    }
}

for (const button of elements.portalButtons) {
    button.addEventListener('click', () => openPortalLogin(button.dataset.portal));
}
elements.backToPortals.addEventListener('click', () => {
    showAuth('portal');
    setStatus('');
});
elements.loginTab.addEventListener('click', () => setAuthMode('login'));
elements.registerTab.addEventListener('click', () => setAuthMode('register'));
elements.loginForm.addEventListener('submit', handleLogin);
elements.registerForm.addEventListener('submit', handleRegistration);
elements.adminCompanyAccountForm.addEventListener('submit', handleCompanyAccountCreate);
elements.adminAnalyticsRefresh.addEventListener('click', refreshAdminAnalytics);
elements.placementDriveForm.addEventListener('submit', handlePlacementDriveSave);
elements.placementDriveCancel.addEventListener('click', cancelPlacementDriveEdit);
elements.profileForm.addEventListener('submit', handleProfileSave);
elements.studentOpportunityFilters.addEventListener('submit', (event) => {
    event.preventDefault();
});
elements.studentOpportunitySearch.addEventListener('input', renderStudentOpportunities);
for (const filter of [
    elements.studentLocationFilter,
    elements.studentEmploymentTypeFilter,
    elements.studentPackageFilter,
    elements.studentEligibilityFilter
]) {
    if (filter) filter.addEventListener('change', renderStudentOpportunities);
}
elements.studentClearFilters.addEventListener('click', clearStudentOpportunityFilters);
if (elements.studentAppSearch) {
    elements.studentAppSearch.addEventListener('input', () => renderStudentApplications(studentApplications));
}
if (elements.studentAppStatusFilter) {
    elements.studentAppStatusFilter.addEventListener('change', () => renderStudentApplications(studentApplications));
}
if (elements.studentAppClearFilters) {
    elements.studentAppClearFilters.addEventListener('click', clearStudentApplicationFilters);
}
if (elements.studentEditProfileBtn) {
    elements.studentEditProfileBtn.addEventListener('click', () => {
        if (currentStudentProfile) renderProfile(currentStudentProfile);
        studentProfileSummary.hidden = true;
        elements.profileForm.hidden = false;
        elements.studentEditProfileBtn.hidden = true;
        setStatus('');
    });
}
if (elements.profileCancelEditBtn) {
    elements.profileCancelEditBtn.addEventListener('click', () => {
        if (currentStudentProfile) renderProfile(currentStudentProfile);
        elements.profileForm.hidden = true;
        studentProfileSummary.hidden = false;
        if (elements.studentEditProfileBtn) elements.studentEditProfileBtn.hidden = false;
        setStatus('');
    });
}
window.addEventListener('cc:departments-loaded', () => {
    if (currentStudentProfile) {
        renderProfile(currentStudentProfile);
        renderStudentDashboard(currentStudentProfile);
    }
});
elements.companyForm.addEventListener('submit', handleCompanySave);
elements.logoutButton.addEventListener('click', handleLogout);
elements.companyLogoutButton.addEventListener('click', handleLogout);
elements.adminLogoutButton.addEventListener('click', handleLogout);
elements.companyEditButton.addEventListener('click', () => {
    setCompanyMode('edit');
    setStatus('');
});
elements.companyCancelButton.addEventListener('click', cancelCompanyEdit);
elements.companyDeleteButton.addEventListener('click', handleCompanyDelete);

async function initialize() {
    elements.loginTab.disabled = true;
    elements.registerTab.disabled = true;
    for (const button of elements.portalButtons) {
        button.disabled = true;
    }
    setStatus('Connecting securely…');

    try {
        await refreshCsrfToken();
        elements.loginTab.disabled = false;
        elements.registerTab.disabled = false;
        for (const button of elements.portalButtons) {
            button.disabled = false;
        }

        try {
            const result = await request('/api/auth/me');
            await showRoleDashboard(result.data.user);
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                showAuth('portal');
                setStatus('Choose your portal to sign in or create a student account.');
                return;
            }
            throw error;
        }
    } catch (error) {
        elements.loginTab.disabled = false;
        elements.registerTab.disabled = false;
        for (const button of elements.portalButtons) {
            button.disabled = false;
        }
        showAuth('portal');
        setStatus(error.message, 'error');
    }
}

initialize();


/* === CampusConnect Portal Extensions: Company & Admin Extensions === */
(function initPortalExtensions() {
    const companyOverviewCards = document.querySelector('#company-overview-cards');
    const companyInterviewsSection = document.querySelector('#company-interviews-section');
    const companyInterviewsList = document.querySelector('#company-interviews-list');
    const adminAnnouncementForm = document.querySelector('#admin-announcement-form');
    const adminAnnouncementsList = document.querySelector('#admin-announcements-list');

    function fmtDateTime(value) {
        if (!value) return 'TBD';
        const d = new Date(value.replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(value);
        return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    }

    function makeEmptyState(text) {
        const p = document.createElement('p');
        p.className = 'student-state is-empty';
        p.textContent = text;
        return p;
    }

    async function loadCompanyDashboardExtensions() {
        if (!companyOverviewCards && !companyInterviewsList) return;
        try {
            const [drivesRes, appsRes, interviewsRes] = await Promise.all([
                request('/api/companies/me/placement-drives'),
                request('/api/companies/me/applications'),
                request('/api/companies/me/interviews')
            ]);
            const drives = drivesRes.data || [];
            const apps = appsRes.data || [];
            const interviews = interviewsRes.data || [];

            if (companyOverviewCards) {
                const activeDrives = drives.filter((d) => d.status === 'published').length;
                const shortlisted = apps.filter((a) => a.status === 'shortlisted').length;
                const selected = apps.filter((a) => a.status === 'selected').length;
                const stats = [
                    ['Active Drives', activeDrives],
                    ['Total Applicants', apps.length],
                    ['Shortlisted', shortlisted],
                    ['Selected', selected],
                    ['Interviews', interviews.length]
                ];
                const frag = document.createDocumentFragment();
                for (const [label, value] of stats) {
                    const card = document.createElement('article');
                    card.className = 'student-overview-card';
                    const lbl = document.createElement('span');
                    lbl.className = 'overview-label';
                    lbl.textContent = label;
                    const val = document.createElement('strong');
                    val.className = 'overview-value';
                    val.textContent = String(value);
                    card.append(lbl, val);
                    frag.append(card);
                }
                companyOverviewCards.replaceChildren(frag);
            }

            if (companyInterviewsSection && companyInterviewsList) {
                companyInterviewsSection.hidden = false;
                if (interviews.length === 0) {
                    companyInterviewsList.replaceChildren(makeEmptyState('No interviews scheduled yet.'));
                } else {
                    const frag = document.createDocumentFragment();
                    for (const item of interviews) {
                        const card = document.createElement('article');
                        card.className = 'placement-drive-card';
                        const h4 = document.createElement('h4');
                        h4.textContent = `${item.studentName} — ${item.jobRole} (Round ${item.roundNumber})`;
                        const meta = document.createElement('p');
                        meta.className = 'drive-description';
                        const modeLabel = item.interviewMode === 'online' ? 'Online' : 'In-person';
                        meta.textContent = `${fmtDateTime(item.scheduledAt)} · ${modeLabel} · Status: ${item.status}`;
                        card.append(h4, meta);
                        frag.append(card);
                    }
                    companyInterviewsList.replaceChildren(frag);
                }
            }
        } catch {
            if (companyInterviewsList) {
                companyInterviewsList.replaceChildren(makeEmptyState('Unable to load company interviews.'));
            }
        }
    }

    async function loadAdminAnnouncements() {
        if (!adminAnnouncementsList) return;
        try {
            const res = await request('/api/admin/announcements');
            const items = res.data || [];
            if (items.length === 0) {
                adminAnnouncementsList.replaceChildren(makeEmptyState('No announcements published yet.'));
                return;
            }
            const frag = document.createDocumentFragment();
            for (const item of items) {
                const card = document.createElement('article');
                card.className = 'placement-drive-card';
                const h4 = document.createElement('h4');
                h4.textContent = `${item.title} (${item.audience})`;
                const msg = document.createElement('p');
                msg.className = 'drive-description';
                msg.textContent = item.message;
                const actions = document.createElement('div');
                actions.className = 'company-actions';
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'danger-button';
                delBtn.textContent = 'Delete';
                delBtn.addEventListener('click', async () => {
                    try {
                        await request(`/api/admin/announcements/${item.id}`, {
                            method: 'DELETE',
                            csrf: true
                        });
                        setStatus('Announcement deleted.', 'success');
                        await loadAdminAnnouncements();
                    } catch (err) {
                        setStatus(err.message, 'error');
                    }
                });
                actions.append(delBtn);
                card.append(h4, msg, actions);
                frag.append(card);
            }
            adminAnnouncementsList.replaceChildren(frag);
        } catch {
            adminAnnouncementsList.replaceChildren(makeEmptyState('Unable to load announcements.'));
        }
    }

    if (adminAnnouncementForm) {
        adminAnnouncementForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const fd = new FormData(adminAnnouncementForm);
            try {
                await request('/api/admin/announcements', {
                    method: 'POST',
                    csrf: true,
                    body: {
                        title: String(fd.get('title') || '').trim(),
                        audience: String(fd.get('audience') || 'all').trim(),
                        message: String(fd.get('message') || '').trim()
                    }
                });
                adminAnnouncementForm.reset();
                setStatus('Announcement published.', 'success');
                await loadAdminAnnouncements();
            } catch (err) {
                setStatus(err.message, 'error');
            }
        });
    }

    const observer = new MutationObserver(() => {
        if (!elements.companyView.hidden) {
            loadCompanyDashboardExtensions();
        }
        if (!elements.adminView.hidden) {
            loadAdminAnnouncements();
        }
    });

    for (const target of [elements.companyView, elements.adminView]) {
        if (target) {
            observer.observe(target, { attributes: true, attributeFilter: ['hidden'] });
        }
    }
})();
