const express = require('express');

const adminController = require('../controllers/adminController');
const announcementController = require('../controllers/announcementController');
const driveApprovalController = require('../controllers/driveApprovalController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireCsrf, requireTrustedOrigin } = require('../middleware/security');

const router = express.Router();
const adminOnly = [requireAuth, requireRoles('admin')];
const trustedMutation = [requireTrustedOrigin, requireCsrf];

router.get(
    '/analytics',
    ...adminOnly,
    adminController.getAdminAnalytics
);
router.get(
    '/announcements',
    ...adminOnly,
    announcementController.getAnnouncements
);
router.post(
    '/announcements',
    ...adminOnly,
    ...trustedMutation,
    announcementController.createAnnouncement
);
router.delete(
    '/announcements/:id',
    ...adminOnly,
    ...trustedMutation,
    announcementController.deleteAnnouncement
);
router.get(
    '/placement-drives/pending',
    ...adminOnly,
    driveApprovalController.listPendingDriveSubmissions
);
router.patch(
    '/placement-drives/:id/approve',
    ...adminOnly,
    ...trustedMutation,
    driveApprovalController.approveDriveSubmission
);
router.patch(
    '/placement-drives/:id/reject',
    ...adminOnly,
    ...trustedMutation,
    driveApprovalController.rejectDriveSubmission
);

module.exports = router;
