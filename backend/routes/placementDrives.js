const express = require('express');

const placementDriveController = require('../controllers/placementDriveController');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
    requireCsrf,
    requireTrustedOrigin
} = require('../middleware/security');

const router = express.Router();
const authenticateAdmin = [requireAuth, requireRoles('admin')];
const authenticateDriveReader = [requireAuth, requireRoles('admin', 'student')];
const trustedMutation = [requireTrustedOrigin, requireCsrf];

router.get('/', ...authenticateDriveReader, placementDriveController.getPlacementDrives);
router.get('/:id', ...authenticateAdmin, placementDriveController.getPlacementDriveById);
router.post(
    '/',
    ...authenticateAdmin,
    ...trustedMutation,
    placementDriveController.createPlacementDrive
);
router.put(
    '/:id',
    ...authenticateAdmin,
    ...trustedMutation,
    placementDriveController.updatePlacementDrive
);
router.delete(
    '/:id',
    ...authenticateAdmin,
    ...trustedMutation,
    placementDriveController.deletePlacementDrive
);

module.exports = router;
