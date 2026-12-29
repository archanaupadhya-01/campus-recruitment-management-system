const { randomBytes, randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { pool } = require('../config/db');
const { getAuthConfig } = require('../config/auth');
const {
    ACCESS_COOKIE,
    JWT_AUDIENCE,
    JWT_ISSUER
} = require('../middleware/auth');
const {
    CSRF_COOKIE,
    clearCsrfCookieOptions,
    createCsrfToken,
    csrfCookieOptions,
    isValidCsrfToken
} = require('../middleware/security');

const BCRYPT_COST = 12;
const JWT_LIFETIME_SECONDS = 15 * 60;
const ACCESS_COOKIE_OPTIONS = {
    httpOnly: true,
    maxAge: JWT_LIFETIME_SECONDS * 1000,
    path: '/',
    sameSite: 'strict'
};

let dummyPasswordHashPromise;

function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseRegistration(body) {
    if (!isObject(body)) {
        return { error: 'A JSON object is required' };
    }

    if (Object.hasOwn(body, 'role') && body.role !== 'student') {
        return { status: 403, error: 'Public registration is limited to students' };
    }

    const email = typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';
    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return { error: 'A valid email address is required' };
    }

    if (
        typeof body.password !== 'string'
        || body.password.length < 12
        || Buffer.byteLength(body.password, 'utf8') > 72
    ) {
        return {
            error: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes'
        };
    }

    const firstName = typeof body.first_name === 'string'
        ? body.first_name.trim()
        : '';
    const lastName = typeof body.last_name === 'string'
        ? body.last_name.trim()
        : '';

    if (!firstName || firstName.length > 100) {
        return { error: 'First name is required and must be 100 characters or fewer' };
    }

    if (!lastName || lastName.length > 100) {
        return { error: 'Last name is required and must be 100 characters or fewer' };
    }

    return {
        value: {
            email,
            password: body.password,
            firstName,
            lastName
        }
    };
}

function parseCompanyAccount(body) {
    if (!isObject(body)) {
        return { error: 'A JSON object is required' };
    }

    if (Object.hasOwn(body, 'role')) {
        return { error: 'Account role is assigned by the server' };
    }
    if (Object.keys(body).some((field) => field !== 'email' && field !== 'password')) {
        return { error: 'Only email and password are allowed' };
    }

    const email = typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';
    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return { error: 'A valid email address is required' };
    }

    if (
        typeof body.password !== 'string'
        || body.password.length < 12
        || Buffer.byteLength(body.password, 'utf8') > 72
    ) {
        return {
            error: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes'
        };
    }

    return {
        value: { email, password: body.password }
    };
}

function normalizeLogin(body) {
    if (!isObject(body)) {
        return null;
    }

    const email = typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || typeof body.password !== 'string'
        || Buffer.byteLength(body.password, 'utf8') > 72
    ) {
        return null;
    }

    return { email, password: body.password };
}

function safeUser(user) {
    return {
        id: String(user.id),
        email: user.email,
        role: user.role
    };
}

function accessCookieOptions() {
    const { secureCookies } = getAuthConfig();
    return {
        ...ACCESS_COOKIE_OPTIONS,
        secure: secureCookies
    };
}

function setCsrfCookie(res, token) {
    res.cookie(CSRF_COOKIE, token, csrfCookieOptions());
}

function setAuthenticationCookies(res, user) {
    const { jwtSecret } = getAuthConfig();
    const accessToken = jwt.sign(
        { role: user.role, jti: randomUUID() },
        jwtSecret,
        {
            algorithm: 'HS256',
            audience: JWT_AUDIENCE,
            expiresIn: JWT_LIFETIME_SECONDS,
            issuer: JWT_ISSUER,
            subject: String(user.id)
        }
    );
    const csrfToken = createCsrfToken();

    res.cookie(ACCESS_COOKIE, accessToken, accessCookieOptions());
    setCsrfCookie(res, csrfToken);
    return csrfToken;
}

async function getDummyPasswordHash() {
    if (!dummyPasswordHashPromise) {
        const randomPassword = randomBytes(32).toString('hex');
        dummyPasswordHashPromise = bcrypt.hash(randomPassword, BCRYPT_COST);
    }

    return dummyPasswordHashPromise;
}

function getCsrfToken(req, res) {
    const existingToken = req.cookies?.[CSRF_COOKIE];
    const csrfToken = existingToken
        && isValidCsrfToken(existingToken)
        ? existingToken
        : createCsrfToken();

    setCsrfCookie(res, csrfToken);
    return res.status(200).json({
        success: true,
        data: { csrfToken }
    });
}

async function registerStudent(req, res) {
    const parsed = parseRegistration(req.body);
    if (parsed.error) {
        return res.status(parsed.status || 400).json({
            success: false,
            message: parsed.error
        });
    }

    const { email, password, firstName, lastName } = parsed.value;
    let connection;

    try {
        const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.execute(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            [email, passwordHash, 'student']
        );
        await connection.execute(
            'INSERT INTO student_profiles (user_id, first_name, last_name) VALUES (?, ?, ?)',
            [result.insertId, firstName, lastName]
        );
        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Student account created',
            data: {
                id: String(result.insertId),
                email,
                role: 'student',
                firstName,
                lastName
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Student registration rollback failed:', rollbackError.code || rollbackError.message);
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists'
            });
        }

        console.error('Student registration failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to create student account'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function createCompanyAccount(req, res) {
    const parsed = parseCompanyAccount(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const { email, password } = parsed.value;

    try {
        const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
        const [result] = await pool.execute(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            [email, passwordHash, 'company']
        );

        return res.status(201).json({
            success: true,
            message: 'Company account created',
            data: {
                id: String(result.insertId),
                email,
                role: 'company'
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists'
            });
        }

        console.error('Company account creation failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to create company account'
        });
    }
}

async function login(req, res) {
    const credentials = normalizeLogin(req.body);
    if (!credentials) {
        return res.status(400).json({
            success: false,
            message: 'A valid email and password are required'
        });
    }

    try {
        const [rows] = await pool.execute(
            'SELECT id, email, password_hash, role, is_active FROM users WHERE email = ?',
            [credentials.email]
        );
        const user = rows[0];
        const passwordHash = user
            ? user.password_hash
            : await getDummyPasswordHash();
        const passwordMatches = await bcrypt.compare(credentials.password, passwordHash);

        if (!user || !user.is_active || !passwordMatches) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const csrfToken = setAuthenticationCookies(res, user);
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: safeUser(user),
                csrfToken
            }
        });
    } catch (error) {
        console.error('Login failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to log in'
        });
    }
}

function logout(req, res) {
    const options = clearCsrfCookieOptions();
    res.clearCookie(ACCESS_COOKIE, {
        ...options,
        httpOnly: true
    });
    res.clearCookie(CSRF_COOKIE, options);

    return res.status(200).json({
        success: true,
        message: 'Logged out'
    });
}

function getCurrentUser(req, res) {
    return res.status(200).json({
        success: true,
        data: {
            user: {
                id: req.auth.id,
                email: req.auth.email,
                role: req.auth.role
            }
        }
    });
}

module.exports = {
    getCsrfToken,
    getCurrentUser,
    login,
    logout,
    createCompanyAccount,
    registerStudent
};
