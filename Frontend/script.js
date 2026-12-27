'use strict';

const csrfTokenUrl = '/api/auth/csrf';
let csrfToken = null;

const elements = {
    status: document.querySelector('#status-message'),
    authView: document.querySelector('#auth-view'),
    profileView: document.querySelector('#profile-view'),
    authTitle: document.querySelector('#auth-title'),
    authDescription: document.querySelector('#auth-description'),
    loginTab: document.querySelector('#login-tab'),
    registerTab: document.querySelector('#register-tab'),
    loginForm: document.querySelector('#login-panel'),
    registerForm: document.querySelector('#register-panel'),
    loginEmail: document.querySelector('#login-email'),
    profileEmail: document.querySelector('#profile-email'),
    profileForm: document.querySelector('#profile-form'),
    logoutButton: document.querySelector('#logout-button')
};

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
        response = await fetch(path, {
            method,
            credentials: 'same-origin',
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

function showAuth(mode = 'login') {
    elements.authView.hidden = false;
    elements.profileView.hidden = true;
    setAuthMode(mode);
}

function setAuthMode(mode) {
    const isLogin = mode === 'login';
    elements.authTitle.textContent = isLogin ? 'Welcome back' : 'Create your account';
    elements.authDescription.textContent = isLogin
        ? 'Sign in to manage your profile.'
        : 'Start with a student account. You can complete your profile after signing in.';
    elements.loginTab.classList.toggle('is-active', isLogin);
    elements.registerTab.classList.toggle('is-active', !isLogin);
    elements.loginTab.setAttribute('aria-selected', String(isLogin));
    elements.registerTab.setAttribute('aria-selected', String(!isLogin));
    elements.loginForm.hidden = !isLogin;
    elements.registerForm.hidden = isLogin;
}

function showProfile(user) {
    elements.authView.hidden = true;
    elements.profileView.hidden = false;
    elements.profileEmail.textContent = user.email;
}

async function refreshCsrfToken() {
    const result = await request(csrfTokenUrl);
    csrfToken = result.data.csrfToken;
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

async function loadProfile(message = '') {
    const result = await request('/api/students/me');
    showProfile(result.data.user);
    renderProfile(result.data.profile);
    setStatus(message);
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
        await loadProfile('You are signed in.');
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
        renderProfile(result.data.profile);
        setStatus('Your profile has been saved.', 'success');
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            csrfToken = null;
            showAuth('login');
            setStatus('Your session expired. Sign in again to continue.', 'error');
            return;
        }
        setStatus(error.message, 'error');
    } finally {
        submitButton.disabled = false;
    }
}

async function handleLogout() {
    elements.logoutButton.disabled = true;
    setStatus('Signing you out…');

    try {
        await request('/api/auth/logout', {
            method: 'POST',
            csrf: true
        });
        csrfToken = null;
        showAuth('login');
        setStatus('You have signed out.', 'success');
    } catch (error) {
        setStatus(error.message, 'error');
    } finally {
        elements.logoutButton.disabled = false;
    }
}

elements.loginTab.addEventListener('click', () => setAuthMode('login'));
elements.registerTab.addEventListener('click', () => setAuthMode('register'));
elements.loginForm.addEventListener('submit', handleLogin);
elements.registerForm.addEventListener('submit', handleRegistration);
elements.profileForm.addEventListener('submit', handleProfileSave);
elements.logoutButton.addEventListener('click', handleLogout);

async function initialize() {
    elements.loginTab.disabled = true;
    elements.registerTab.disabled = true;
    setStatus('Connecting securely…');

    try {
        await refreshCsrfToken();
        elements.loginTab.disabled = false;
        elements.registerTab.disabled = false;

        try {
            await loadProfile();
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                showAuth('login');
                setStatus('Sign in or create a student account to continue.');
                return;
            }
            throw error;
        }
    } catch (error) {
        elements.loginTab.disabled = false;
        elements.registerTab.disabled = false;
        showAuth('login');
        setStatus(error.message, 'error');
    }
}

initialize();
