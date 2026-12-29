const express = require('express');

const companyController = require('../controllers/companyController');
const companyDashboardController = require('../controllers/companyDashboardController');
const driveApprovalController = require('../controllers/driveApprovalController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const router = express.Router();
const authenticate = requireAuth;
const companyOrAdmin = requireRoles('company', 'admin');
const companyOnly = requireRoles('company');
const trustedMutation = [requireTrustedOrigin, requireCsrf];

router.get(
    '/me',
    authenticate,
    companyOnly,
    companyController.getMyCompany
);
router.get(
    '/me/applications',
    authenticate,
    companyOnly,
    companyController.getCompanyApplications
);
router.get(
    '/me/placement-drives',
    authenticate,
    companyOnly,
    companyController.getMyPlacementDrives
);
router.post(
    '/me/placement-drives',
    authenticate,
    companyOnly,
    ...trustedMutation,
    driveApprovalController.submitCompanyPlacementDrive
);
router.patch(
    '/me/applications/:id/status',
    authenticate,
    companyOnly,
    ...trustedMutation,
    companyController.updateCompanyApplicationStatus
);
router.get(
    '/me/interviews',
    authenticate,
    companyOnly,
    companyDashboardController.getMyCompanyInterviews
);
router.post(
    '/me/interviews',
    authenticate,
    companyOnly,
    ...trustedMutation,
    companyDashboardController.scheduleCompanyInterview
);
router.patch(
    '/me/interviews/:id/status',
    authenticate,
    companyOnly,
    ...trustedMutation,
    companyDashboardController.updateCompanyInterviewStatus
);
router.get(
    '/',
    authenticate,
    requireRoles('admin'),
    companyController.getCompanies
);
router.get(
    '/:id',
    authenticate,
    companyOrAdmin,
    companyController.getCompanyById
);
router.post(
    '/',
    authenticate,
    companyOnly,
    ...trustedMutation,
    companyController.createCompany
);
router.put(
    '/:id',
    authenticate,
    companyOrAdmin,
    ...trustedMutation,
    companyController.updateCompany
);
router.delete(
    '/:id',
    authenticate,
    companyOrAdmin,
    ...trustedMutation,
    companyController.deleteCompany
);

module.exports = router;
