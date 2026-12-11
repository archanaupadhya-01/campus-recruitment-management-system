const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const test = require('node:test');

const originalJwtSecret = process.env.JWT_SECRET;
const originalAppOrigin = process.env.APP_ORIGIN;
process.env.JWT_SECRET = 'test-only-jwt-secret-with-at-least-32-bytes';
process.env.APP_ORIGIN = 'http://localhost:3000';

const { pool } = require('../config/db');
const { getAuthConfig } = require('../config/auth');
const authController = require('../controllers/authController');
const {
    ACCESS_COOKIE,
    JWT_AUDIENCE,
    JWT_ISSUER,
    requireAuth,
    requireRoles
} = require('../middleware/auth');
const {
    CSRF_COOKIE,
    createCsrfToken,
    isValidCsrfToken,
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const validPassword = 'VeryStrongPassword123';

test.after(() => {
    if (originalJwtSecret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = originalJwtSecret;
    }

    if (originalAppOrigin === undefined) {
        delete process.env.APP_ORIGIN;
    } else {
        process.env.APP_ORIGIN = originalAppOrigin;
    }
});

function createResponse() {
    return {
        statusCode: undefined,
        payload: undefined,
        cookies: [],
        clearedCookies: [],
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.payload = data;
            return this;
        },
        cookie(name, value, options) {
            this.cookies.push({ name, value, options });
            return this;
        },
        clearCookie(name, options) {
            this.clearedCookies.push({ name, options });
            return this;
        }
    };
}

function createRequest({ body = {}, cookies = {}, headers = {}, auth } = {}) {
    return {
        body,
        cookies,
        headers: Object.fromEntries(
            Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value])
        ),
        auth,
        get(name) {
            return this.headers[name.toLowerCase()];
        }
    };
}

async function invoke(handler, requestOptions = {}) {
    const req = createRequest(requestOptions);
    const res = createResponse();
    let nextCalled = false;
    await handler(req, res, () => {
        nextCalled = true;
    });
    return { req, res, nextCalled };
}

async function withMockedPool(overrides, callback) {
    const originals = {};
    for (const [method, implementation] of Object.entries(overrides)) {
        originals[method] = pool[method];
        pool[method] = implementation;
    }

    try {
        await callback();
    } finally {
        for (const [method, implementation] of Object.entries(originals)) {
            pool[method] = implementation;
        }
    }
}

function createValidToken(userId = '42', role = 'student') {
    const { jwtSecret } = getAuthConfig();
    return jwt.sign(
        { role, jti: 'test-token-id' },
        jwtSecret,
        {
            algorithm: 'HS256',
            audience: JWT_AUDIENCE,
            expiresIn: 900,
            issuer: JWT_ISSUER,
            subject: userId
        }
    );
}

test('requires a strong JWT secret and a valid production origin', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalSecret = process.env.JWT_SECRET;

    try {
        process.env.JWT_SECRET = 'short';
        assert.throws(() => getAuthConfig(), /JWT_SECRET must contain at least 32 bytes/);

        process.env.JWT_SECRET = 'test-only-jwt-secret-with-at-least-32-bytes';
        process.env.NODE_ENV = 'production';
        process.env.APP_ORIGIN = 'http://localhost:3000';
        assert.throws(() => getAuthConfig(), /APP_ORIGIN must use HTTPS in production/);
    } finally {
        if (originalNodeEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = originalNodeEnv;
        }

        if (originalSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalSecret;
        }

        process.env.APP_ORIGIN = 'http://localhost:3000';
    }
});

test('issues signed CSRF tokens and rejects tampering', () => {
    const token = createCsrfToken();

    assert.equal(isValidCsrfToken(token), true);
    assert.equal(isValidCsrfToken(`${token.slice(0, -1)}x`), false);
    assert.equal(isValidCsrfToken(undefined), false);
});

test('allows only the configured browser origin for authentication mutations', async () => {
    const allowed = await invoke(requireTrustedOrigin, {
        headers: { Origin: 'http://localhost:3000' }
    });
    const denied = await invoke(requireTrustedOrigin, {
        headers: { Origin: 'https://attacker.example' }
    });

    assert.equal(allowed.res.statusCode, undefined);
    assert.equal(allowed.nextCalled, true);
    assert.equal(denied.res.statusCode, 403);
});

test('requires matching signed CSRF cookie and request header', async () => {
    const token = createCsrfToken();
    let nextCalled = false;
    const request = createRequest({
        cookies: { [CSRF_COOKIE]: token },
        headers: { 'X-CSRF-Token': token }
    });
    const response = createResponse();

    requireCsrf(request, response, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, true);

    const invalid = await invoke(requireCsrf, {
        cookies: { [CSRF_COOKIE]: token },
        headers: { 'X-CSRF-Token': 'tampered-token' }
    });
    assert.equal(invalid.res.statusCode, 403);
});

test('rejects attempts to register non-student roles without database access', async () => {
    let databaseCalled = false;

    await withMockedPool({
        getConnection: async () => {
            databaseCalled = true;
            throw new Error('Database should not be called');
        }
    }, async () => {
        const { res } = await invoke(authController.registerStudent, {
            body: {
                email: 'admin@example.com',
                password: validPassword,
                first_name: 'Admin',
                last_name: 'User',
                role: 'admin'
            }
        });

        assert.equal(res.statusCode, 403);
        assert.equal(databaseCalled, false);
    });
});

test('registers a student transactionally with a password hash', async () => {
    const statements = [];
    let storedPasswordHash;
    const connection = {
        async beginTransaction() {
            statements.push('BEGIN');
        },
        async execute(sql, params) {
            statements.push(sql);
            if (sql.startsWith('INSERT INTO users')) {
                storedPasswordHash = params[1];
                return [{ insertId: 42 }];
            }

            assert.deepEqual(params, [42, 'Ada', 'Lovelace']);
            return [{ affectedRows: 1 }];
        },
        async commit() {
            statements.push('COMMIT');
        },
        async rollback() {
            statements.push('ROLLBACK');
        },
        release() {
            statements.push('RELEASE');
        }
    };

    await withMockedPool({
        getConnection: async () => connection
    }, async () => {
        const { res } = await invoke(authController.registerStudent, {
            body: {
                email: '  ADA@example.com ',
                password: validPassword,
                first_name: ' Ada ',
                last_name: ' Lovelace ',
                role: 'student'
            }
        });

        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.payload.data, {
            id: '42',
            email: 'ada@example.com',
            role: 'student',
            firstName: 'Ada',
            lastName: 'Lovelace'
        });
        assert.notEqual(storedPasswordHash, validPassword);
        assert.match(storedPasswordHash, /^\$2[aby]\$12\$/);
        assert.equal(await bcrypt.compare(validPassword, storedPasswordHash), true);
        assert.deepEqual(statements, [
            'BEGIN',
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            'INSERT INTO student_profiles (user_id, first_name, last_name) VALUES (?, ?, ?)',
            'COMMIT',
            'RELEASE'
        ]);
        assert.equal(res.cookies.length, 0);
    });
});

test('rolls back both registration inserts if profile creation fails', async () => {
    const statements = [];
    const connection = {
        async beginTransaction() {
            statements.push('BEGIN');
        },
        async execute(sql) {
            statements.push(sql);
            if (sql.startsWith('INSERT INTO student_profiles')) {
                const error = new Error('Profile insert failed');
                error.code = 'ER_BAD_FIELD_ERROR';
                throw error;
            }

            return [{ insertId: 43 }];
        },
        async commit() {
            statements.push('COMMIT');
        },
        async rollback() {
            statements.push('ROLLBACK');
        },
        release() {
            statements.push('RELEASE');
        }
    };

    await withMockedPool({
        getConnection: async () => connection
    }, async () => {
        const { res } = await invoke(authController.registerStudent, {
            body: {
                email: 'rollback@example.com',
                password: validPassword,
                first_name: 'Test',
                last_name: 'Student'
            }
        });

        assert.equal(res.statusCode, 500);
        assert.ok(statements.includes('ROLLBACK'));
        assert.equal(statements.includes('COMMIT'), false);
        assert.equal(statements.at(-1), 'RELEASE');
    });
});

test('logs in with a short-lived HttpOnly JWT cookie without returning the JWT', async () => {
    const passwordHash = await bcrypt.hash(validPassword, 4);
    const user = {
        id: '42',
        email: 'ada@example.com',
        password_hash: passwordHash,
        role: 'student',
        is_active: 1
    };

    await withMockedPool({
        execute: async () => [[user], []]
    }, async () => {
        const { res } = await invoke(authController.login, {
            body: { email: ' ADA@example.com ', password: validPassword }
        });

        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.data.user.email, 'ada@example.com');
        assert.equal(Object.hasOwn(res.payload.data, 'accessToken'), false);
        const accessCookie = res.cookies.find((cookie) => cookie.name === ACCESS_COOKIE);
        const csrfCookie = res.cookies.find((cookie) => cookie.name === CSRF_COOKIE);

        assert.ok(accessCookie);
        assert.equal(accessCookie.options.httpOnly, true);
        assert.equal(accessCookie.options.sameSite, 'strict');
        assert.equal(accessCookie.options.secure, false);
        const claims = jwt.verify(accessCookie.value, getAuthConfig().jwtSecret, {
            algorithms: ['HS256'],
            audience: JWT_AUDIENCE,
            issuer: JWT_ISSUER
        });
        assert.equal(claims.sub, '42');
        assert.equal(claims.exp - claims.iat, 900);

        assert.ok(csrfCookie);
        assert.equal(csrfCookie.options.httpOnly, true);
        assert.equal(csrfCookie.value, res.payload.data.csrfToken);
        assert.equal(isValidCsrfToken(csrfCookie.value), true);
    });
});

test('rejects invalid credentials without setting authentication cookies', async () => {
    const passwordHash = await bcrypt.hash(validPassword, 4);
    const user = {
        id: '42',
        email: 'ada@example.com',
        password_hash: passwordHash,
        role: 'student',
        is_active: 1
    };

    await withMockedPool({
        execute: async () => [[user], []]
    }, async () => {
        const { res } = await invoke(authController.login, {
            body: { email: user.email, password: 'IncorrectPassword123' }
        });

        assert.equal(res.statusCode, 401);
        assert.equal(res.payload.message, 'Invalid email or password');
        assert.equal(res.cookies.length, 0);
    });
});

test('requires a valid JWT and an active database account', async () => {
    const request = createRequest({
        cookies: { [ACCESS_COOKIE]: createValidToken() }
    });
    const response = createResponse();
    let nextCalled = false;

    await withMockedPool({
        execute: async () => [[{
            id: '42',
            email: 'ada@example.com',
            role: 'student',
            is_active: 1
        }], []]
    }, async () => {
        await requireAuth(request, response, () => {
            nextCalled = true;
        });
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(request.auth, {
        id: '42',
        email: 'ada@example.com',
        role: 'student',
        tokenId: 'test-token-id'
    });

    const inactiveResponse = createResponse();
    await withMockedPool({
        execute: async () => [[{
            id: '42',
            email: 'ada@example.com',
            role: 'student',
            is_active: 0
        }], []]
    }, async () => {
        await requireAuth(request, inactiveResponse, () => {
            assert.fail('inactive accounts must not be authenticated');
        });
    });
    assert.equal(inactiveResponse.statusCode, 401);
});

test('enforces role checks on authenticated requests', async () => {
    let nextCalled = false;
    const { res } = await invoke(requireRoles('admin'), {
        auth: { id: '42', role: 'student' }
    });

    requireRoles('student')(
        createRequest({ auth: { id: '42', role: 'student' } }),
        createResponse(),
        () => {
            nextCalled = true;
        }
    );

    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, true);
});
