const express = require('express');

const authController = require('../controllers/authController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const router = express.Router();

router.get('/csrf', authController.getCsrfToken);
router.post('/register', requireTrustedOrigin, requireCsrf, authController.registerStudent);
router.post(
    '/company-accounts',
    requireTrustedOrigin,
    requireCsrf,
    requireAuth,
    requireRoles('admin'),
    authController.createCompanyAccount
);
router.post('/login', requireTrustedOrigin, requireCsrf, authController.login);
router.post('/logout', requireTrustedOrigin, requireCsrf, authController.logout);
router.get('/me', requireAuth, authController.getCurrentUser);

module.exports = router;
