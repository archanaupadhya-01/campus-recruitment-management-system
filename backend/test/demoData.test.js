const assert = require('node:assert/strict');
const test = require('node:test');

const {
    ANNOUNCEMENTS,
    COMPANIES,
    DEPARTMENTS,
    DRIVES,
    STUDENTS,
    buildApplicationPlan,
    getHistoryStatuses,
    isStudentEligible
} = require('../scripts/demoData');

test('synthetic dataset has unique institutional identities and an intentional application mix', () => {
    const applications = buildApplicationPlan();
    const interviewApplications = applications.filter(
        (application) => application.status === 'interview' || application.status === 'selected'
    );
    const applicationStatuses = new Map();
    for (const application of applications) {
        applicationStatuses.set(
            application.status,
            (applicationStatuses.get(application.status) || 0) + 1
        );
    }

    assert.equal(STUDENTS.length, 15);
    assert.equal(COMPANIES.length, 6);
    assert.equal(DRIVES.length, 10);
    assert.equal(applications.length, 41);
    assert.equal(interviewApplications.length, 11);
    assert.equal(ANNOUNCEMENTS.length, 5);
    assert.deepEqual(Object.fromEntries(applicationStatuses), {
        submitted: 9,
        under_review: 7,
        interview: 7,
        shortlisted: 8,
        selected: 4,
        rejected: 5,
        withdrawn: 1
    });
    assert.equal(new Set(STUDENTS.map((student) => student.email)).size, STUDENTS.length);
    assert.equal(new Set(STUDENTS.map((student) => student.studentNumber)).size, STUDENTS.length);
    assert.equal(new Set(COMPANIES.map((company) => company.email)).size, COMPANIES.length);
    assert.ok(STUDENTS.every((student) => (
        /^1BM(?:23|24)(?:CS|IT|EC|EE|ME)\d{3}$/.test(student.studentNumber)
        && student.email.endsWith('.test')
        && !student.email.includes('demo')
    )));
    assert.ok(COMPANIES.every((company) => (
        company.email.endsWith('.test')
        && company.website.endsWith('.test')
        && company.contactEmail.endsWith('.test')
        && company.contactPhone
        && !company.email.includes('demo')
    )));
    assert.ok(DRIVES.every((drive) => (
        !drive.title.toLowerCase().includes('demo')
        && !drive.description.toLowerCase().includes('demonstration')
        && !drive.opening.title.toLowerCase().includes('demo')
        && drive.opening.salaryPackage
    )));
    assert.ok(ANNOUNCEMENTS.every((announcement) => (
        !announcement.title.toLowerCase().includes('demo')
        && !announcement.message.toLowerCase().includes('demonstration')
    )));
});

test('demo applications are unique, eligible, and distributed across every student and drive', () => {
    const applications = buildApplicationPlan();
    const pairs = new Set();
    const studentCounts = new Map();
    const driveCounts = new Map();

    for (const application of applications) {
        const key = `${application.studentIndex}:${application.driveIndex}`;
        assert.equal(pairs.has(key), false);
        pairs.add(key);

        assert.equal(
            isStudentEligible(
                STUDENTS[application.studentIndex],
                DRIVES[application.driveIndex]
            ),
            true
        );
        studentCounts.set(
            application.studentIndex,
            (studentCounts.get(application.studentIndex) || 0) + 1
        );
        driveCounts.set(
            application.driveIndex,
            (driveCounts.get(application.driveIndex) || 0) + 1
        );
    }

    assert.equal(studentCounts.size, STUDENTS.length);
    assert.equal(driveCounts.size, DRIVES.length);
    assert.ok([...studentCounts.values()].every((count) => count >= 1));
    assert.ok([...driveCounts.values()].every((count) => count >= 1));
    assert.ok(STUDENTS.every((student) => DEPARTMENTS.includes(student.department)));
});

test('status histories end at each application status and interview records map to interview outcomes', () => {
    const applications = buildApplicationPlan();

    for (const application of applications) {
        const history = getHistoryStatuses(application.status);
        assert.equal(history[0], 'submitted');
        assert.equal(history[history.length - 1], application.status);
    }

    const interviewApplications = applications.filter(
        (application) => application.status === 'interview' || application.status === 'selected'
    );
    assert.equal(interviewApplications.length, 11);
});
