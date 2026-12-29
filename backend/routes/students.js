const express = require('express');

const studentController = require('../controllers/studentController');
const studentPlacementController = require('../controllers/studentPlacementController');
const studentDashboardController = require('../controllers/studentDashboardController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const router = express.Router();
const authenticateStudent = [requireAuth, requireRoles('student')];

router.get(
    '/me',
    ...authenticateStudent,
    studentController.getMyStudentProfile
);
router.patch(
    '/me',
    ...authenticateStudent,
    requireTrustedOrigin,
    requireCsrf,
    studentController.updateMyStudentProfile
);
router.get(
    '/opportunities',
    ...authenticateStudent,
    studentPlacementController.getStudentOpportunities
);
router.get(
    '/applications',
    ...authenticateStudent,
    studentPlacementController.getMyApplications
);
router.get(
    '/interviews',
    ...authenticateStudent,
    studentDashboardController.getMyInterviews
);
router.get(
    '/interviews/upcoming',
    ...authenticateStudent,
    studentDashboardController.getMyUpcomingInterviews
);
router.get(
    '/announcements',
    ...authenticateStudent,
    studentDashboardController.getStudentAnnouncements
);
router.post(
    '/applications',
    ...authenticateStudent,
    requireTrustedOrigin,
    requireCsrf,
    studentPlacementController.applyToJobOpening
);

module.exports = router;
