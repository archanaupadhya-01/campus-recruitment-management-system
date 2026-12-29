const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const placementDriveController = require('../controllers/placementDriveController');
const placementDriveRoutes = require('../routes/placementDrives');
const { requireAuth } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const adminAuth = {
    id: '1',
    email: 'admin@example.com',
    role: 'admin'
};

const validDrive = {
    companyId: '4',
    jobRole: 'Software Engineer',
    description: 'Campus engineering role',
    employmentType: 'full_time',
    minimumCgpa: 7.5,
    applicationDeadline: '2027-01-15T17:30',
    salaryPackage: '12 LPA'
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

async function invoke(handler, { auth = adminAuth, body = {}, params = {}, query = {} } = {}) {
    const req = { auth, body, params, query };
    const res = createResponse();
    await handler(req, res);
    return { req, res };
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

function createConnection(execute) {
    const statements = [];
    return {
        statements,
        connection: {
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
        }
    };
}

function routeFor(method, routePath) {
    const layer = placementDriveRoutes.stack.find(
        (entry) => entry.route?.path === routePath && entry.route.methods[method]
    );
    assert.ok(layer, `${method.toUpperCase()} ${routePath} route should be registered`);
    return layer.route.stack.map((entry) => entry.handle);
}

test('allows students and admins to list drives while protecting drive details and mutations', () => {
    const routes = [
        ['get', '/', placementDriveController.getPlacementDrives, ['admin', 'student']],
        ['get', '/:id', placementDriveController.getPlacementDriveById, ['admin']],
        ['post', '/', placementDriveController.createPlacementDrive, ['admin']],
        ['put', '/:id', placementDriveController.updatePlacementDrive, ['admin']],
        ['delete', '/:id', placementDriveController.deletePlacementDrive, ['admin']]
    ];

    for (const [method, path, controller, allowedRoles] of routes) {
        const handlers = routeFor(method, path);
        assert.equal(handlers[0], requireAuth);
        assert.equal(typeof handlers[1], 'function');
        assert.equal(handlers.at(-1), controller);
        for (const role of ['admin', 'student']) {
            let nextCalled = false;
            const response = createResponse();
            handlers[1](
                { auth: { id: '2', role } },
                response,
                () => {
                    nextCalled = true;
                }
            );
            assert.equal(nextCalled, allowedRoles.includes(role));
            assert.equal(response.statusCode, allowedRoles.includes(role) ? undefined : 403);
        }

        const unauthenticatedResponse = createResponse();
        handlers[1]({}, unauthenticatedResponse, () => {
            assert.fail('Unauthenticated requests must not pass role authorization');
        });
        assert.equal(unauthenticatedResponse.statusCode, 401);

        const companyResponse = createResponse();
        handlers[1](
            { auth: { id: '3', role: 'company' } },
            companyResponse,
            () => assert.fail('Company users must not pass drive authorization')
        );
        assert.equal(companyResponse.statusCode, 403);

        if (['post', 'put', 'delete'].includes(method)) {
            assert.ok(handlers.includes(requireTrustedOrigin));
            assert.ok(handlers.includes(requireCsrf));
        }
    }
});

test('lists drives with their company, job role, package and eligibility data', async () => {
    const sqlRows = [{
        id: 8,
        companyId: 4,
        companyName: 'Example Systems',
        title: 'Software Engineer',
        description: 'Campus role',
        applicationDeadline: '2027-01-15T17:30',
        status: 'draft',
        jobOpeningId: 12,
        jobRole: 'Software Engineer',
        jobDescription: 'Campus role',
        employmentType: 'full_time',
        salaryPackage: '12 LPA',
        minimumCgpa: '7.50'
    }];

    await withMockedPool({
        execute: async (sql) => {
            assert.match(sql, /FROM placement_drives d/);
            assert.match(sql, /LEFT JOIN eligibility_criteria/);
            return [sqlRows, []];
        }
    }, async () => {
        const { res } = await invoke(placementDriveController.getPlacementDrives);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data[0], {
            id: '8',
            companyId: '4',
            companyName: 'Example Systems',
            title: 'Software Engineer',
            description: 'Campus role',
            applicationDeadline: '2027-01-15T17:30',
            status: 'draft',
            jobOpenings: [{
                id: '12',
                title: 'Software Engineer',
                description: 'Campus role',
                employmentType: 'full_time',
                salaryPackage: '12 LPA',
                minimumCgpa: '7.50'
            }]
        });

        test('filters student drive listings to published drives with open deadlines', async () => {
            await withMockedPool({
                execute: async (sql) => {
                    assert.match(sql, /WHERE d\.status = 'published'/);
                    assert.match(sql, /d\.application_deadline IS NULL OR d\.application_deadline > CURRENT_TIMESTAMP/);
                    return [[], []];
                }
            }, async () => {
                const { res } = await invoke(placementDriveController.getPlacementDrives, {
                    auth: { id: '2', email: 'student@example.com', role: 'student' }
                });
                assert.equal(res.statusCode, 200);
                assert.deepEqual(res.payload.data, []);
            });
        });
    });
});

test('gets an individual placement drive and validates its ID', async () => {
    const driveRow = {
        id: 8,
        companyId: 4,
        companyName: 'Example Systems',
        title: 'Software Engineer',
        description: 'Campus role',
        applicationDeadline: '2027-01-15T17:30',
        status: 'draft',
        jobOpeningId: 12,
        jobRole: 'Software Engineer',
        jobDescription: 'Campus role',
        employmentType: 'full_time',
        salaryPackage: '12 LPA',
        minimumCgpa: '7.50'
    };

    await withMockedPool({
        execute: async (sql, params) => {
            assert.match(sql, /WHERE d\.id = \?/);
            assert.deepEqual(params, ['8']);
            return [[driveRow], []];
        }
    }, async () => {
        const { res } = await invoke(placementDriveController.getPlacementDriveById, {
            params: { id: '8' }
        });
        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.data.jobOpenings[0].id, '12');
    });

    let queried = false;
    await withMockedPool({
        execute: async () => {
            queried = true;
            return [[], []];
        }
    }, async () => {
        const { res } = await invoke(placementDriveController.getPlacementDriveById, {
            params: { id: 'not-an-id' }
        });
        assert.equal(res.statusCode, 400);
    });
    assert.equal(queried, false);
});

test('rejects invalid drive fields before opening a database connection', async () => {
    let connectionRequested = false;
    await withMockedPool({
        getConnection: async () => {
            connectionRequested = true;
            throw new Error('Database should not be called');
        }
    }, async () => {
        for (const body of [
            { ...validDrive, companyId: '0' },
            { ...validDrive, jobRole: '  ' },
            { ...validDrive, employmentType: 'permanent' },
            { ...validDrive, minimumCgpa: 10.01 },
            { ...validDrive, status: 'secret' },
            { ...validDrive, applicationDeadline: '2027-02-30T10:00' },
            { ...validDrive, unexpected: 'value' }
        ]) {
            const { res } = await invoke(placementDriveController.createPlacementDrive, { body });
            assert.equal(res.statusCode, 400);
        }
    });
    assert.equal(connectionRequested, false);
});

test('creates drive, job opening and eligibility criteria in one transaction', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id FROM companies')) {
            return [[{ id: 4 }], []];
        }
        if (sql.startsWith('INSERT INTO placement_drives')) {
            return [{ insertId: 8 }, []];
        }
        if (sql.startsWith('INSERT INTO job_openings')) {
            return [{ insertId: 12 }, []];
        }
        if (sql.startsWith('INSERT INTO eligibility_criteria')) {
            return [{ insertId: 15 }, []];
        }
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.createPlacementDrive, {
            body: validDrive
        });

        assert.equal(res.statusCode, 201);
        assert.equal(res.payload.data.id, '8');
        assert.equal(res.payload.data.salaryPackage, '12 LPA');
        assert.equal(res.payload.data.status, 'draft');
        assert.equal(mock.statements.at(-2).sql, 'COMMIT');
        assert.equal(mock.statements.at(-1).sql, 'RELEASE');
        assert.deepEqual(mock.statements[2].params, [
            '4',
            'Software Engineer',
            'Campus engineering role',
            '2027-01-15 17:30:00',
            'draft'
        ]);
        assert.deepEqual(mock.statements[3].params, [
            8,
            'Software Engineer',
            'Campus engineering role',
            'full_time',
            '12 LPA'
        ]);
        assert.deepEqual(mock.statements[4].params, [12, 7.5]);
    });
});

test('updates an existing drive and its related job and criteria atomically', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id, status FROM placement_drives')) {
            return [[{ id: 8, status: 'draft' }], []];
        }
        if (sql.startsWith('SELECT id FROM companies')) return [[{ id: 4 }], []];
        if (sql.startsWith('SELECT id FROM job_openings')) return [[{ id: 12 }], []];
        if (sql.startsWith('SELECT id FROM eligibility_criteria')) return [[{ id: 15 }], []];
        if (sql.startsWith('UPDATE') || sql.startsWith('INSERT INTO eligibility_criteria')) {
            return [{ affectedRows: 1 }, []];
        }
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.updatePlacementDrive, {
            params: { id: '8' },
            body: { ...validDrive, jobRole: 'Senior Engineer', status: 'published' }
        });

        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.data.jobRole, 'Senior Engineer');
        assert.equal(res.payload.data.status, 'published');
        assert.equal(mock.statements.at(-2).sql, 'COMMIT');
        assert.ok(mock.statements.some((statement) => statement.sql.startsWith('UPDATE eligibility_criteria')));
    });
});

test('refuses single-role editing when the drive has multiple job openings', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id, status FROM placement_drives')) {
            return [[{ id: 8, status: 'draft' }], []];
        }
        if (sql.startsWith('SELECT id FROM companies')) return [[{ id: 4 }], []];
        if (sql.startsWith('SELECT id FROM job_openings')) {
            return [[{ id: 12 }, { id: 13 }], []];
        }
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.updatePlacementDrive, {
            params: { id: '8' },
            body: validDrive
        });
        assert.equal(res.statusCode, 409);
        assert.ok(mock.statements.some((statement) => statement.sql === 'ROLLBACK'));
        assert.equal(mock.statements.some((statement) => statement.sql.startsWith('UPDATE')), false);
    });
});

test('rejects invalid drive deletion IDs without opening a database connection', async () => {
    await withMockedPool({
        getConnection: async () => assert.fail('Invalid IDs must not open a connection')
    }, async () => {
        for (const id of ['0', '-2', 'abc', '18446744073709551616']) {
            const { res } = await invoke(placementDriveController.deletePlacementDrive, {
                params: { id }
            });
            assert.equal(res.statusCode, 400);
        }
    });
});

test('returns not found and rolls back when a placement drive does not exist', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id FROM placement_drives')) return [[], []];
        assert.fail(`Unexpected SQL query: ${sql}`);
    });
    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.deletePlacementDrive, {
            params: { id: '404' }
        });
        assert.equal(res.statusCode, 404);
        assert.ok(mock.statements.some((statement) => statement.sql === 'ROLLBACK'));
    });
});

test('deletes dependent interviews, application history, applications, and the drive transactionally', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id FROM placement_drives')) return [[{ id: 8 }], []];
        if (sql.startsWith('SELECT id FROM job_openings')) return [[{ id: 12 }, { id: 13 }], []];
        if (sql.startsWith('SELECT id FROM applications')) return [[{ id: 40 }, { id: 41 }], []];
        if (sql.startsWith('DELETE FROM interview_schedules')) return [{ affectedRows: 3 }, []];
        if (sql.startsWith('DELETE FROM application_status_history')) return [{ affectedRows: 7 }, []];
        if (sql.startsWith('DELETE FROM applications')) return [{ affectedRows: 2 }, []];
        if (sql.startsWith('DELETE FROM placement_drives')) return [{ affectedRows: 1 }, []];
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.deletePlacementDrive, {
            params: { id: '8' }
        });
        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.success, true);
    });

    const deleteStatements = mock.statements
        .filter((statement) => statement.sql.startsWith('DELETE FROM'))
        .map((statement) => statement.sql.match(/^DELETE FROM (\w+)/)[1]);
    assert.deepEqual(deleteStatements, [
        'interview_schedules',
        'application_status_history',
        'applications',
        'placement_drives'
    ]);
    assert.deepEqual(
        mock.statements.filter((statement) => statement.sql.startsWith('DELETE FROM'))[0].params,
        [40, 41]
    );
    assert.ok(mock.statements.some((statement) => statement.sql === 'COMMIT'));
});

test('deletes pending or rejected drives without dependent applications', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.startsWith('SELECT id FROM placement_drives')) return [[{ id: 9 }], []];
        if (sql.startsWith('SELECT id FROM job_openings')) return [[{ id: 14 }], []];
        if (sql.startsWith('SELECT id FROM applications')) return [[], []];
        if (sql.startsWith('DELETE FROM placement_drives')) return [{ affectedRows: 1 }, []];
        assert.fail(`Unexpected SQL query: ${sql}`);
    });
    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(placementDriveController.deletePlacementDrive, {
            params: { id: '9' }
        });
        assert.equal(res.statusCode, 200);
        assert.ok(mock.statements.some((statement) => statement.sql === 'COMMIT'));
    });
});
