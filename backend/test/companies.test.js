const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const companyController = require('../controllers/companyController');
const companyRoutes = require('../routes/companies');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const companyAuth = {
    id: '84',
    email: 'company@example.com',
    role: 'company'
};

const validCompany = {
    name: '  Example Systems  ',
    industry: '  Technology ',
    website: 'https://example.com',
    description: 'Recruitment partner',
    contactEmail: ' Careers@Example.com ',
    contactPhone: '+1 555 0100'
};

function createResponse() {
    return {
        statusCode: undefined,
        payload: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.payload = data;
            return this;
        }
    };
}

async function invoke(handler, {
    auth = companyAuth,
    body = {},
    params = {}
} = {}) {
    const req = { auth, body, params };
    const res = createResponse();
    await handler(req, res);
    return { req, res };
}

async function withMockedExecute(execute, callback) {
    const originalExecute = pool.execute;
    pool.execute = execute;

    try {
        await callback();
    } finally {
        pool.execute = originalExecute;
    }
}

async function withMockedConnection(getConnection, callback) {
    const originalGetConnection = pool.getConnection;
    pool.getConnection = getConnection;

    try {
        await callback();
    } finally {
        pool.getConnection = originalGetConnection;
    }
}

function createConnection(execute) {
    const statements = [];
    return {
        statements,
        async execute(sql, params = []) {
            statements.push({ sql, params });
            return execute(sql, params);
        },
        async beginTransaction() {
            statements.push({ sql: 'BEGIN' });
        },
        async commit() {
            statements.push({ sql: 'COMMIT' });
        },
        async rollback() {
            statements.push({ sql: 'ROLLBACK' });
        },
        release() {
            statements.push({ sql: 'RELEASE' });
        }
    };
}

function routeFor(method, routePath) {
    const layer = companyRoutes.stack.find(
        (entry) => entry.route?.path === routePath && entry.route.methods[method]
    );
    assert.ok(layer, `${method.toUpperCase()} ${routePath} route should be registered`);
    return layer.route.stack.map((entry) => entry.handle);
}

async function checkRoleMiddleware(middleware, role, expectedStatus) {
    const req = { auth: { id: '84', role } };
    const res = createResponse();
    let nextCalled = false;

    middleware(req, res, () => {
        nextCalled = true;
    });

    assert.equal(res.statusCode, expectedStatus);
    assert.equal(nextCalled, expectedStatus === undefined);
}

test('registers all company routes with authentication, roles, and CSRF on mutations', () => {
    const routes = [
        ['get', '/me', 'getMyCompany'],
        ['get', '/me/applications', 'getCompanyApplications'],
        ['get', '/me/placement-drives', 'getMyPlacementDrives'],
        ['patch', '/me/applications/:id/status', 'updateCompanyApplicationStatus'],
        ['get', '/', 'getCompanies'],
        ['get', '/:id', 'getCompanyById'],
        ['post', '/', 'createCompany'],
        ['put', '/:id', 'updateCompany'],
        ['delete', '/:id', 'deleteCompany']
    ];

    for (const [method, routePath, controllerName] of routes) {
        const handlers = routeFor(method, routePath);
        assert.equal(handlers[0], requireAuth);
        assert.equal(handlers.at(-1), companyController[controllerName]);

        if (['post', 'put', 'delete'].includes(method)) {
            assert.ok(handlers.includes(requireTrustedOrigin));
            assert.ok(handlers.includes(requireCsrf));
        }
        if (method === 'patch') {
            assert.ok(handlers.includes(requireTrustedOrigin));
            assert.ok(handlers.includes(requireCsrf));
        }
    }
});

test('restricts list to admins, profile creation to company users, and item access to owners/admins', async () => {
    await checkRoleMiddleware(routeFor('get', '/')[1], 'company', 403);
    await checkRoleMiddleware(routeFor('get', '/')[1], 'admin', undefined);
    await checkRoleMiddleware(routeFor('post', '/')[1], 'admin', 403);
    await checkRoleMiddleware(routeFor('post', '/')[1], 'company', undefined);

    for (const method of ['get', 'put', 'delete']) {
        const middleware = routeFor(method, '/:id')[1];
        await checkRoleMiddleware(middleware, 'student', 403);
        await checkRoleMiddleware(middleware, 'company', undefined);
        await checkRoleMiddleware(middleware, 'admin', undefined);
    }

    await checkRoleMiddleware(routeFor('get', '/me')[1], 'admin', 403);
    await checkRoleMiddleware(routeFor('get', '/me')[1], 'company', undefined);
    await checkRoleMiddleware(routeFor('get', '/me/applications')[1], 'student', 403);
    await checkRoleMiddleware(routeFor('get', '/me/applications')[1], 'company', undefined);
    await checkRoleMiddleware(routeFor('get', '/me/placement-drives')[1], 'student', 403);
    await checkRoleMiddleware(routeFor('get', '/me/placement-drives')[1], 'admin', 403);
    await checkRoleMiddleware(routeFor('get', '/me/placement-drives')[1], 'company', undefined);
    await checkRoleMiddleware(
        routeFor('patch', '/me/applications/:id/status')[1],
        'student',
        403
    );
    await checkRoleMiddleware(
        routeFor('patch', '/me/applications/:id/status')[1],
        'company',
        undefined
    );
});

test('lists only placement drives owned by the authenticated company', async () => {
    const drive = {
        driveId: 7,
        driveTitle: 'Campus Hiring',
        status: 'published',
        applicationDeadline: '2027-02-20T17:00',
        jobOpeningId: 19,
        jobRole: 'Data Analyst',
        description: 'Analyze company data',
        minimumCgpa: '7.50',
        salaryPackage: '10 LPA'
    };

    await withMockedExecute(async (sql, params) => {
        assert.match(sql, /FROM companies c/);
        assert.match(sql, /JOIN placement_drives d ON d\.company_id = c\.id/);
        assert.match(sql, /WHERE c\.user_id = \?/);
        assert.deepEqual(params, ['84']);
        return [[drive], []];
    }, async () => {
        const { res } = await invoke(companyController.getMyPlacementDrives);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, [{
            ...drive,
            driveId: '7',
            jobOpeningId: '19'
        }]);
    });
});

test('lists only applications belonging to the authenticated company', async () => {
    const row = {
        id: 31,
        firstName: 'Taylor',
        lastName: 'Student',
        studentEmail: 'taylor@example.com',
        cgpa: '8.75',
        jobRole: 'Software Engineer',
        status: 'under_review',
        appliedAt: '2026-12-28T12:00:00'
    };

    await withMockedExecute(async (sql, params) => {
        assert.match(sql, /JOIN companies c ON c\.id = d\.company_id/);
        assert.match(sql, /WHERE c\.user_id = \?/);
        assert.deepEqual(params, ['84']);
        return [[row], []];
    }, async () => {
        const { res } = await invoke(companyController.getCompanyApplications);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data[0], {
            ...row,
            id: '31',
            studentName: 'Taylor Student'
        });
    });
});

test('updates an owned application status and records its history transactionally', async () => {
    const mock = createConnection(async (sql, params) => {
        if (sql.startsWith('SELECT a.id, a.status')) {
            assert.match(sql, /WHERE a\.id = \? AND c\.user_id = \?/);
            assert.deepEqual(params, ['31', '84']);
            return [[{ id: 31, status: 'submitted' }], []];
        }
        if (sql.startsWith('UPDATE applications')) {
            assert.deepEqual(params, ['shortlisted', '31']);
            return [{ affectedRows: 1 }, []];
        }
        if (sql.startsWith('INSERT INTO application_status_history')) {
            assert.deepEqual(params, ['31', 'shortlisted', '84', 'Status updated by company']);
            return [{ insertId: 12 }, []];
        }
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedConnection(async () => mock, async () => {
        const { res } = await invoke(companyController.updateCompanyApplicationStatus, {
            params: { id: '31' },
            body: { status: 'shortlisted' }
        });
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, { id: '31', status: 'shortlisted' });
        assert.ok(mock.statements.some((statement) => statement.sql === 'COMMIT'));
        assert.ok(mock.statements.some((statement) => statement.sql === 'RELEASE'));
    });
});

test('rejects invalid statuses and prevents updates to another company application', async () => {
    let connectionRequested = false;
    await withMockedConnection(async () => {
        connectionRequested = true;
        throw new Error('Database should not be called for invalid status');
    }, async () => {
        const { res } = await invoke(companyController.updateCompanyApplicationStatus, {
            params: { id: '31' },
            body: { status: 'invented_status' }
        });
        assert.equal(res.statusCode, 400);
    });
    assert.equal(connectionRequested, false);

    const mock = createConnection(async (sql, params) => {
        assert.match(sql, /WHERE a\.id = \? AND c\.user_id = \?/);
        assert.deepEqual(params, ['31', '84']);
        return [[], []];
    });
    await withMockedConnection(async () => mock, async () => {
        const { res } = await invoke(companyController.updateCompanyApplicationStatus, {
            params: { id: '31' },
            body: { status: 'rejected' }
        });
        assert.equal(res.statusCode, 404);
        assert.ok(mock.statements.some((statement) => statement.sql === 'ROLLBACK'));
        assert.equal(
            mock.statements.some((statement) => statement.sql.startsWith('UPDATE applications')),
            false
        );
    });
});

test('creates a company profile for its authenticated account with normalized values', async () => {
    let query;
    let params;

    await withMockedExecute(async (sql, values) => {
        query = sql;
        params = values;
        return [{ insertId: 12 }];
    }, async () => {
        const { res } = await invoke(companyController.createCompany, {
            body: validCompany
        });

        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.payload.data, {
            id: '12',
            userId: '84',
            email: 'company@example.com',
            name: 'Example Systems',
            industry: 'Technology',
            website: 'https://example.com/',
            description: 'Recruitment partner',
            contactEmail: 'careers@example.com',
            contactPhone: '+1 555 0100'
        });
        assert.match(query, /^INSERT INTO companies \(user_id, name, industry, website, description, contact_email, contact_phone\)/);
        assert.deepEqual(params, [
            '84',
            'Example Systems',
            'Technology',
            'https://example.com/',
            'Recruitment partner',
            'careers@example.com',
            '+1 555 0100'
        ]);
    });
});

test('rejects invalid company payload fields before querying MySQL', async () => {
    let executeCalled = false;
    const invalidPayloads = [
        {},
        { ...validCompany, name: '  ' },
        { ...validCompany, name: 'x'.repeat(201) },
        { ...validCompany, industry: 42 },
        { ...validCompany, website: 'javascript:alert(1)' },
        { ...validCompany, contactEmail: 'not-an-email' },
        { ...validCompany, contactPhone: 'x'.repeat(31) },
        { ...validCompany, description: 'é'.repeat(32768) },
        { ...validCompany, location: 'Not in existing schema' },
        JSON.parse('{"__proto__": {"role": "admin"}, "name": "Example"}')
    ];

    await withMockedExecute(async () => {
        executeCalled = true;
        return [{ insertId: 1 }];
    }, async () => {
        for (const body of invalidPayloads) {
            const { res } = await invoke(companyController.createCompany, { body });
            assert.equal(res.statusCode, 400, JSON.stringify(body));
        }
    });

    assert.equal(executeCalled, false);
});

test('returns conflict when this company account already has a profile', async () => {
    await withMockedExecute(async () => {
        const error = new Error('Duplicate company user');
        error.code = 'ER_DUP_ENTRY';
        throw error;
    }, async () => {
        const { res } = await invoke(companyController.createCompany, {
            body: validCompany
        });

        assert.equal(res.statusCode, 409);
        assert.match(res.payload.message, /already exists/);
    });
});

test('lists companies for admin with their account email and stable ordering', async () => {
    const companies = [{ id: '12', name: 'Example Systems', email: 'company@example.com' }];
    let query;

    await withMockedExecute(async (sql) => {
        query = sql;
        return [companies];
    }, async () => {
        const { res } = await invoke(companyController.getCompanies, {
            auth: { id: '1', email: 'admin@example.com', role: 'admin' }
        });

        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, companies);
        assert.match(query, /JOIN users u ON u\.id = c\.user_id/);
        assert.match(query, /ORDER BY c\.name ASC, c\.id ASC/);
    });
});

test('gets a company by id and scopes company users to their own profile', async () => {
    const company = { id: '12', userId: '84', name: 'Example Systems' };
    let query;
    let params;

    await withMockedExecute(async (sql, values) => {
        query = sql;
        params = values;
        return [[company]];
    }, async () => {
        const { res } = await invoke(companyController.getCompanyById, {
            params: { id: '12' }
        });

        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, company);
        assert.match(query, /WHERE c\.id = \? AND c\.user_id = \?$/);
        assert.deepEqual(params, ['12', '84']);
    });
});

test('admins can get another company and invalid or inaccessible IDs are handled safely', async () => {
    await withMockedExecute(async (sql, params) => {
        assert.match(sql, /WHERE c\.id = \?$/);
        assert.deepEqual(params, ['12']);
        return [[{ id: '12', userId: '84', name: 'Example Systems' }]];
    }, async () => {
        const { res } = await invoke(companyController.getCompanyById, {
            auth: { id: '1', email: 'admin@example.com', role: 'admin' },
            params: { id: '12' }
        });
        assert.equal(res.statusCode, 200);
    });

    let databaseCalled = false;
    await withMockedExecute(async () => {
        databaseCalled = true;
        return [[], []];
    }, async () => {
        const invalid = await invoke(companyController.getCompanyById, {
            params: { id: '0' }
        });
        assert.equal(invalid.res.statusCode, 400);

        const hidden = await invoke(companyController.getCompanyById, {
            params: { id: '12' }
        });
        assert.equal(hidden.res.statusCode, 404);
    });

    assert.equal(databaseCalled, true);
});

test('gets the authenticated company profile at /me', async () => {
    const company = { id: '12', userId: '84', name: 'Example Systems' };

    await withMockedExecute(async (sql, params) => {
        assert.match(sql, /WHERE c\.user_id = \?$/);
        assert.deepEqual(params, ['84']);
        return [[company]];
    }, async () => {
        const { res } = await invoke(companyController.getMyCompany);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, company);
    });
});

test('updates a company profile with parameterized values and returns the saved row', async () => {
    const updatedCompany = { id: '12', userId: '84', name: 'Updated Systems' };
    const queries = [];

    await withMockedExecute(async (sql, params) => {
        queries.push({ sql, params });
        if (sql.startsWith('UPDATE companies')) {
            return [{ affectedRows: 1 }];
        }
        return [[updatedCompany]];
    }, async () => {
        const { res } = await invoke(companyController.updateCompany, {
            params: { id: '12' },
            body: {
                name: 'Updated Systems',
                industry: null,
                website: null,
                description: 'Updated',
                contactEmail: null,
                contactPhone: null
            }
        });

        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, updatedCompany);
        assert.match(queries[0].sql, /^UPDATE companies SET name = \?, industry = \?, website = \?, description = \?, contact_email = \?, contact_phone = \? WHERE id = \? AND user_id = \?$/);
        assert.deepEqual(queries[0].params, [
            'Updated Systems',
            null,
            null,
            'Updated',
            null,
            null,
            '12',
            '84'
        ]);
        assert.match(queries[1].sql, /WHERE c\.id = \? AND c\.user_id = \?$/);
    });
});

test('rejects invalid update data and returns not found for a non-owned profile', async () => {
    let executeCalled = false;

    await withMockedExecute(async () => {
        executeCalled = true;
        return [[], []];
    }, async () => {
        const invalid = await invoke(companyController.updateCompany, {
            params: { id: 'invalid' },
            body: validCompany
        });
        assert.equal(invalid.res.statusCode, 400);

        const badPayload = await invoke(companyController.updateCompany, {
            params: { id: '12' },
            body: { ...validCompany, website: 'ftp://example.com' }
        });
        assert.equal(badPayload.res.statusCode, 400);
        assert.equal(executeCalled, false);
    });

    await withMockedExecute(async (sql) => {
        if (sql.startsWith('UPDATE companies')) {
            return [{ affectedRows: 0 }];
        }
        return [[], []];
    }, async () => {
        const { res } = await invoke(companyController.updateCompany, {
            params: { id: '12' },
            body: validCompany
        });
        assert.equal(res.statusCode, 404);
    });
});

test('deletes only the profile when it has no drives and returns not found otherwise', async () => {
    const statements = [];

    await withMockedExecute(async (sql, params) => {
        statements.push({ sql, params });
        if (sql.startsWith('SELECT c.id')) {
            return [[{ id: '12' }]];
        }
        if (sql.startsWith('SELECT id FROM placement_drives')) {
            return [[], []];
        }
        return [{ affectedRows: 1 }];
    }, async () => {
        const { res } = await invoke(companyController.deleteCompany, {
            params: { id: '12' }
        });

        assert.equal(res.statusCode, 200);
        assert.equal(statements.length, 3);
        assert.match(statements[2].sql, /^DELETE FROM companies WHERE id = \? AND user_id = \?$/);
        assert.deepEqual(statements[2].params, ['12', '84']);
        assert.doesNotMatch(statements[2].sql, /DELETE FROM users|CASCADE/i);
    });

    let deleteCalled = false;
    await withMockedExecute(async (sql) => {
        if (sql.startsWith('SELECT c.id')) {
            return [[{ id: '12' }]];
        }
        if (sql.startsWith('SELECT id FROM placement_drives')) {
            return [[{ id: '4' }]];
        }
        deleteCalled = true;
        return [{ affectedRows: 1 }];
    }, async () => {
        const { res } = await invoke(companyController.deleteCompany, {
            params: { id: '12' }
        });
        assert.equal(res.statusCode, 409);
        assert.equal(deleteCalled, false);
    });
});

test('maps foreign-key deletion races to conflict and validates deletion IDs', async () => {
    const statements = [];
    await withMockedExecute(async (sql) => {
        statements.push(sql);
        if (sql.startsWith('SELECT c.id')) {
            return [[{ id: '12' }]];
        }
        if (sql.startsWith('SELECT id FROM placement_drives')) {
            return [[], []];
        }
        const error = new Error('Referenced by a concurrent drive');
        error.code = 'ER_ROW_IS_REFERENCED_2';
        throw error;
    }, async () => {
        const { res } = await invoke(companyController.deleteCompany, {
            params: { id: '12' }
        });
        assert.equal(res.statusCode, 409);
    });

    let executeCalled = false;
    await withMockedExecute(async () => {
        executeCalled = true;
        return [[], []];
    }, async () => {
        const { res } = await invoke(companyController.deleteCompany, {
            params: { id: '18446744073709551616' }
        });
        assert.equal(res.statusCode, 400);
    });
    assert.equal(executeCalled, false);
});
