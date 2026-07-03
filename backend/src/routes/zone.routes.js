const express = require('express');
const {
  createZone,
  getZones,
  getZoneById,
  updateZone,
  deleteZone,
} = require('../controllers/zone.controller');
const { zoneValidator } = require('../validators/zone.validator');
const validateRequest = require('../middleware/validateRequest');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect);

router.get('/', getZones);
router.get('/:id', getZoneById);
router.post('/', restrictTo(ROLES.ADMIN), zoneValidator, validateRequest, createZone);
router.put('/:id', restrictTo(ROLES.ADMIN), updateZone);
router.delete('/:id', restrictTo(ROLES.ADMIN), deleteZone);

module.exports = router;
