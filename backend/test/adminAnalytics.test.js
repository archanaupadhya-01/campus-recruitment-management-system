const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const adminController = require('../controllers/adminController');
const adminRoutes = require('../routes/admin');
const { requireAuth } = require('../middleware/auth');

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

async function withMockedExecute(execute, callback) {
    const originalExecute = pool.execute;
    pool.execute = execute;
    try {
        await callback();
    } finally {
        pool.execute = originalExecute;
    }
}

function analyticsRoute() {
    const routeLayer = adminRoutes.stack.find(
        (entry) => entry.route?.path === '/analytics' && entry.route.methods.get
    );
    assert.ok(routeLayer, 'GET /analytics should be registered');
    return routeLayer.route.stack.map((entry) => entry.handle);
}

function makeAnalyticsResults({ empty = false } = {}) {
    return (sql) => {
        if (sql.includes('AS totalPlacementDrives')) {
            return [[{
                totalStudents: empty ? 0 : '15',
                totalCompanies: empty ? 0 : '6',
                totalPlacementDrives: empty ? 0 : '10',
                totalApplications: empty ? 0 : '40',
                selectedStudents: empty ? 0 : '3',
                scheduledInterviews: empty ? 0 : '5'
            }], []];
        }
        if (sql.includes('GROUP BY status')) {
            return [empty ? [] : [
                { status: 'submitted', applicationCount: '7' },
                { status: 'selected', applicationCount: '3' }
            ], []];
        }
        if (sql.includes('FROM departments d')) {
            return [empty ? [] : [{
                id: 2,
                name: 'Computer Science',
                totalStudents: '10',
                selectedStudents: '3'
            }], []];
        }
        if (sql.includes('AS applicantCount')) {
            return [empty ? [] : [{
                id: 8,
                name: 'Example Systems',
                applicantCount: '6',
                applicationCount: '9',
                selectedStudents: '2'
            }], []];
        }
        if (sql.includes('AS appliedAt')) {
            return [empty ? [] : [{
                id: 31,
                studentName: 'Taylor Student',
                studentEmail: 'student@example.test',
                companyName: 'Example Systems',
                jobRole: 'Software Engineer',
                status: 'shortlisted',
                appliedAt: '2026-12-28T12:00:00.000Z'
            }], []];
        }
        if (sql.includes('AS scheduledAt')) {
            return [empty ? [] : [{
                id: 12,
                studentName: 'Taylor Student',
                companyName: 'Example Systems',
                jobRole: 'Software Engineer',
                scheduledAt: '2027-01-05T12:00:00.000Z',
                interviewMode: 'online',
                location: null,
                meetingLink: 'https://meet.example.test/1'
            }], []];
        }
        throw new Error(`Unexpected analytics SQL: ${sql}`);
    };
}

test('admin analytics route requires authentication and the admin role', () => {
    const handlers = analyticsRoute();
    assert.equal(handlers[0], requireAuth);
    assert.equal(handlers[2], adminController.getAdminAnalytics);

    const roleMiddleware = handlers[1];
    for (const [role, expectedStatus] of [
        ['admin', undefined],
        ['student', 403],
        ['company', 403]
    ]) {
        const req = { auth: { id: '1', role } };
        const res = createResponse();
        let nextCalled = false;
        roleMiddleware(req, res, () => {
            nextCalled = true;
        });
        assert.equal(res.statusCode, expectedStatus);
        assert.equal(nextCalled, role === 'admin');
    }
});

test('returns live analytics aggregates and all application statuses', async () => {
    const calls = [];
    await withMockedExecute(async (sql) => {
        calls.push(sql);
        return makeAnalyticsResults()(sql);
    }, async () => {
        const res = createResponse();
        await adminController.getAdminAnalytics({}, res);

        assert.equal(res.statusCode, undefined);
        assert.equal(res.payload.success, true);
        assert.deepEqual(res.payload.data.overview, {
            totalStudents: 15,
            totalCompanies: 6,
            totalPlacementDrives: 10,
            totalApplications: 40,
            selectedStudents: 3,
            scheduledInterviews: 5
        });
        assert.deepEqual(res.payload.data.applicationStatuses, {
            submitted: 7,
            under_review: 0,
            shortlisted: 0,
            interview: 0,
            selected: 3,
            rejected: 0,
            withdrawn: 0
        });
        assert.equal(res.payload.data.departmentStatistics[0].placementRate, 30);
        assert.equal(res.payload.data.companyStatistics[0].applicantCount, 6);
        assert.equal(res.payload.data.recentApplications[0].status, 'shortlisted');
        assert.equal(res.payload.data.upcomingInterviews[0].interviewMode, 'online');
        assert.equal(calls.length, 6);
    });
});

test('returns zero totals and empty lists when the database has no analytics data', async () => {
    await withMockedExecute(async (sql) => makeAnalyticsResults({ empty: true })(sql), async () => {
        const res = createResponse();
        await adminController.getAdminAnalytics({}, res);

        assert.equal(res.payload.success, true);
        assert.equal(res.payload.data.overview.totalApplications, 0);
        assert.ok(
            Object.values(res.payload.data.applicationStatuses).every((count) => count === 0)
        );
        assert.deepEqual(res.payload.data.departmentStatistics, []);
        assert.deepEqual(res.payload.data.companyStatistics, []);
        assert.deepEqual(res.payload.data.recentApplications, []);
        assert.deepEqual(res.payload.data.upcomingInterviews, []);
    });
});

test('reports analytics query failures without exposing database details', async () => {
    const originalConsoleError = console.error;
    console.error = () => {};
    try {
        await withMockedExecute(async () => {
            throw Object.assign(new Error('private database detail'), {
                code: 'ER_NO_SUCH_TABLE'
            });
        }, async () => {
            const res = createResponse();
            await adminController.getAdminAnalytics({}, res);

            assert.equal(res.statusCode, 500);
            assert.equal(res.payload.success, false);
            assert.equal(res.payload.message, 'Unable to load admin analytics');
            assert.equal(JSON.stringify(res.payload).includes('private database detail'), false);
        });
    } finally {
        console.error = originalConsoleError;
    }
});
