const {
    createHmac,
    randomBytes,
    timingSafeEqual
} = require('node:crypto');

const { getAuthConfig } = require('../config/auth');

const CSRF_COOKIE = 'crm_csrf';

function createCsrfToken() {
    const { jwtSecret } = getAuthConfig();
    const nonce = randomBytes(32).toString('base64url');
    const signature = createHmac('sha256', jwtSecret)
        .update(`crm-csrf-v1:${nonce}`)
        .digest('base64url');

    return `${nonce}.${signature}`;
}

function isValidCsrfToken(token) {
    if (
        typeof token !== 'string'
        || !/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(token)
    ) {
        return false;
    }

    const [nonce, signature] = token.split('.');
    const { jwtSecret } = getAuthConfig();
    const expected = createHmac('sha256', jwtSecret)
        .update(`crm-csrf-v1:${nonce}`)
        .digest('base64url');

    return safeEqual(signature, expected);
}

function safeEqual(left, right) {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length
        && timingSafeEqual(leftBuffer, rightBuffer);
}

function csrfCookieOptions() {
    const { secureCookies } = getAuthConfig();
    return {
        httpOnly: true,
        maxAge: 60 * 60 * 1000,
        path: '/',
        sameSite: 'strict',
        secure: secureCookies
    };
}

function clearCsrfCookieOptions() {
    const options = csrfCookieOptions();
    delete options.maxAge;
    return options;
}

function requireTrustedOrigin(req, res, next) {
    const { appOrigin } = getAuthConfig();
    if (req.get('Origin') !== appOrigin) {
        return res.status(403).json({
            success: false,
            message: 'Request origin is not allowed'
        });
    }

    return next();
}

function requireCsrf(req, res, next) {
    const cookieToken = req.cookies?.[CSRF_COOKIE];
    const headerToken = req.get('X-CSRF-Token');

    if (
        !safeEqual(cookieToken || '', headerToken || '')
        || !isValidCsrfToken(cookieToken)
    ) {
        return res.status(403).json({
            success: false,
            message: 'Valid CSRF token required'
        });
    }

    return next();
}

module.exports = {
    CSRF_COOKIE,
    clearCsrfCookieOptions,
    createCsrfToken,
    csrfCookieOptions,
    isValidCsrfToken,
    requireCsrf,
    requireTrustedOrigin
};
