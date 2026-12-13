const express = require('express');

const studentController = require('../controllers/studentController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const router = express.Router();

router.get(
    '/me',
    requireAuth,
    requireRoles('student'),
    studentController.getMyStudentProfile
);
router.patch(
    '/me',
    requireAuth,
    requireRoles('student'),
    requireTrustedOrigin,
    requireCsrf,
    studentController.updateMyStudentProfile
);

module.exports = router;
