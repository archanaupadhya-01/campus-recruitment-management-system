const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const studentDashboardController = require('../controllers/studentDashboardController');
const studentPlacementController = require('../controllers/studentPlacementController');
const studentRoutes = require('../routes/students');
const { requireAuth } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const studentAuth = {
    id: '84',
    email: 'student@example.com',
    role: 'student'
};

const studentProfile = {
    departmentId: 3,
    graduationYear: 2027,
    cgpa: '8.50'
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

async function invoke(handler, { auth = studentAuth, body = {}, params = {} } = {}) {
    const req = { auth, body, params };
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
    const layer = studentRoutes.stack.find(
        (entry) => entry.route?.path === routePath && entry.route.methods[method]
    );
    assert.ok(layer, `${method.toUpperCase()} ${routePath} route should be registered`);
    return layer.route.stack.map((entry) => entry.handle);
}

test('registers student-only opportunity and application routes with CSRF on submission', () => {
    const cases = [
        ['get', '/opportunities', studentPlacementController.getStudentOpportunities],
        ['get', '/applications', studentPlacementController.getMyApplications],
        ['get', '/interviews', studentDashboardController.getMyInterviews],
        ['post', '/applications', studentPlacementController.applyToJobOpening]
    ];

    for (const [method, path, controller] of cases) {
        const handlers = routeFor(method, path);
        assert.equal(handlers[0], requireAuth);
        assert.equal(handlers.at(-1), controller);
        assert.equal(typeof handlers[1], 'function');

        let deniedNext = false;
        const deniedResponse = createResponse();
        handlers[1](
            { auth: { id: '1', role: 'company' } },
            deniedResponse,
            () => {
                deniedNext = true;
            }
        );
        assert.equal(deniedResponse.statusCode, 403);
        assert.equal(deniedNext, false);

        if (method === 'post') {
            assert.ok(handlers.includes(requireTrustedOrigin));
            assert.ok(handlers.includes(requireCsrf));
        }
    }
});

test('lists published opportunities with eligibility reasons and only the student own application', async () => {
    const opportunity = {
        driveId: 8,
        companyName: 'Example Systems',
        driveDescription: 'Campus recruitment',
        applicationDeadline: '2027-01-15T17:30',
        jobOpeningId: 12,
        jobRole: 'Software Engineer',
        jobDescription: 'Backend role',
        employmentType: 'full_time',
        location: 'Bengaluru',
        salaryPackage: '12 LPA',
        minimumCgpa: '8.00',
        graduationYearFrom: 2026,
        graduationYearTo: 2028,
        eligibleDepartmentIds: '2,3',
        applicationId: 40,
        applicationStatus: 'shortlisted'
    };

    await withMockedPool({
        async execute(sql, params) {
            if (sql.includes('FROM student_profiles')) {
                assert.deepEqual(params, ['84']);
                return [[studentProfile], []];
            }
            assert.match(sql, /d\.status = 'published'/);
            assert.match(sql, /a\.student_user_id = \?/);
            assert.deepEqual(params, ['84']);
            return [[opportunity], []];
        }
    }, async () => {
        const { res } = await invoke(studentPlacementController.getStudentOpportunities);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data[0], {
            jobOpeningId: '12',
            driveId: '8',
            companyName: 'Example Systems',
            jobRole: 'Software Engineer',
            description: 'Backend role',
            employmentType: 'full_time',
            location: 'Bengaluru',
            minimumCgpa: '8.00',
            salaryPackage: '12 LPA',
            applicationDeadline: '2027-01-15T17:30',
            eligibility: { eligible: true, reasons: [] },
            application: { id: '40', status: 'shortlisted' }
        });
    });
});

test('returns unmet eligibility criteria without exposing other students', async () => {
    const opportunity = {
        driveId: 8,
        companyName: 'Example Systems',
        jobOpeningId: 12,
        jobRole: 'Software Engineer',
        minimumCgpa: 9,
        graduationYearFrom: 2026,
        graduationYearTo: 2028,
        eligibleDepartmentIds: '2',
        applicationId: null,
        applicationStatus: null
    };

    await withMockedPool({
        async execute(sql) {
            return sql.includes('FROM student_profiles')
                ? [[{ departmentId: 3, graduationYear: 2027, cgpa: '8.50' }], []]
                : [[opportunity], []];
        }
    }, async () => {
        const { res } = await invoke(studentPlacementController.getStudentOpportunities);
        assert.equal(res.payload.data[0].eligibility.eligible, false);
        assert.equal(res.payload.data[0].eligibility.reasons.length, 2);
        assert.equal(Object.hasOwn(res.payload.data[0], 'studentNumber'), false);
    });
});

test('lists only the authenticated student application history and statuses', async () => {
    await withMockedPool({
        async execute(sql, params) {
            assert.match(sql, /WHERE a\.student_user_id = \?/);
            assert.deepEqual(params, ['84']);
            return [[{
                id: 40,
                jobOpeningId: 12,
                driveId: 8,
                status: 'shortlisted',
                appliedAt: '2026-12-28T12:00:00',
                companyName: 'Example Systems',
                jobRole: 'Software Engineer'
            }], []];
        }
    }, async () => {
        const { res } = await invoke(studentPlacementController.getMyApplications);
        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.data[0].status, 'shortlisted');
        assert.equal(res.payload.data[0].id, '40');
    });
});

test('submits an eligible application with initial status history in one transaction', async () => {
    const mock = createConnection(async (sql) => {
        if (sql.includes('FROM job_openings j')) {
            return [[{
                driveId: 8,
                driveStatus: 'published',
                deadlineOpen: 1,
                minimumCgpa: '8.00',
                graduationYearFrom: 2026,
                graduationYearTo: 2028,
                eligibleDepartmentIds: '2,3'
            }], []];
        }
        if (sql.includes('FROM student_profiles')) return [[studentProfile], []];
        if (sql.includes('FROM applications')) return [[], []];
        if (sql.startsWith('INSERT INTO applications')) return [{ insertId: 40 }, []];
        if (sql.startsWith('INSERT INTO application_status_history')) return [{ insertId: 55 }, []];
        assert.fail(`Unexpected SQL query: ${sql}`);
    });

    await withMockedPool({ getConnection: async () => mock.connection }, async () => {
        const { res } = await invoke(studentPlacementController.applyToJobOpening, {
            body: { jobOpeningId: '12' }
        });

        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.payload.data, {
            id: '40',
            jobOpeningId: '12',
            status: 'submitted'
        });
        assert.ok(mock.statements.some((statement) => statement.sql === 'COMMIT'));
        assert.deepEqual(mock.statements.find((statement) => statement.sql.startsWith('INSERT INTO applications')).params, [
            '84',
            '12',
            'submitted'
        ]);
    });
});

test('rejects ineligible, closed, duplicate, and invalid application submissions', async () => {
    const cases = [
        {
            name: 'ineligible',
            opportunity: {
                driveStatus: 'published',
                deadlineOpen: 1,
                minimumCgpa: 9,
                graduationYearFrom: null,
                graduationYearTo: null,
                eligibleDepartmentIds: null
            },
            existing: [],
            expectedStatus: 403
        },
        {
            name: 'closed',
            opportunity: {
                driveStatus: 'closed',
                deadlineOpen: 1,
                minimumCgpa: null,
                graduationYearFrom: null,
                graduationYearTo: null,
                eligibleDepartmentIds: null
            },
            existing: [],
            expectedStatus: 409
        },
        {
            name: 'already applied',
            opportunity: {
                driveStatus: 'published',
                deadlineOpen: 1,
                minimumCgpa: null,
                graduationYearFrom: null,
                graduationYearTo: null,
                eligibleDepartmentIds: null
            },
            existing: [{ id: 40 }],
            expectedStatus: 409
        }
    ];

    for (const scenario of cases) {
        const mock = createConnection(async (sql) => {
            if (sql.includes('FROM job_openings j')) return [[scenario.opportunity], []];
            if (sql.includes('FROM student_profiles')) return [[studentProfile], []];
            if (sql.includes('FROM applications')) return [scenario.existing, []];
            assert.fail(`${scenario.name}: unexpected SQL query: ${sql}`);
        });

        await withMockedPool({ getConnection: async () => mock.connection }, async () => {
            const { res } = await invoke(studentPlacementController.applyToJobOpening, {
                body: { jobOpeningId: '12' }
            });
            assert.equal(res.statusCode, scenario.expectedStatus);
            assert.ok(mock.statements.some((statement) => statement.sql === 'ROLLBACK'));
            assert.equal(
                mock.statements.some((statement) => statement.sql.startsWith('INSERT INTO applications')),
                false
            );
        });
    }

    let connectionRequested = false;
    await withMockedPool({
        getConnection: async () => {
            connectionRequested = true;
            throw new Error('Database should not be called');
        }
    }, async () => {
        const { res } = await invoke(studentPlacementController.applyToJobOpening, {
            body: { jobOpeningId: '0' }
        });
        assert.equal(res.statusCode, 400);
    });
    assert.equal(connectionRequested, false);
});

test('lists all upcoming and completed interviews scoped to the authenticated student', async () => {
    await withMockedPool({
        async execute(sql, params) {
            assert.match(sql, /WHERE a\.student_user_id = \?/);
            assert.deepEqual(params, ['84']);
            return [[
                {
                    id: 1,
                    applicationId: 40,
                    roundNumber: 2,
                    scheduledAt: '2027-02-01T10:00',
                    interviewMode: 'online',
                    location: null,
                    meetingLink: 'https://meet.example.com/round-2',
                    status: 'scheduled',
                    notes: 'Bring portfolio',
                    companyName: 'Example Systems',
                    jobRole: 'Software Engineer',
                    driveTitle: 'Campus Drive'
                },
                {
                    id: 2,
                    applicationId: 40,
                    roundNumber: 1,
                    scheduledAt: '2026-12-20T14:00',
                    interviewMode: 'in_person',
                    location: 'Seminar Hall A',
                    meetingLink: null,
                    status: 'completed',
                    notes: null,
                    companyName: 'Example Systems',
                    jobRole: 'Software Engineer',
                    driveTitle: 'Campus Drive'
                }
            ], []];
        }
    }, async () => {
        const { res } = await invoke(studentDashboardController.getMyInterviews);
        assert.equal(res.statusCode, 200);
        assert.equal(res.payload.data.length, 2);
        assert.equal(res.payload.data[0].status, 'scheduled');
        assert.equal(res.payload.data[1].status, 'completed');
        assert.equal(res.payload.data[1].location, 'Seminar Hall A');
    });
});
