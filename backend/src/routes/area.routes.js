const express = require('express');
const {
  createArea,
  getAreas,
  getAreaById,
  updateArea,
  deleteArea,
} = require('../controllers/area.controller');
const { areaValidator } = require('../validators/area.validator');
const validateRequest = require('../middleware/validateRequest');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect);

router.get('/', getAreas);
router.get('/:id', getAreaById);
router.post('/', restrictTo(ROLES.ADMIN), areaValidator, validateRequest, createArea);
router.put('/:id', restrictTo(ROLES.ADMIN), updateArea);
router.delete('/:id', restrictTo(ROLES.ADMIN), deleteArea);

module.exports = router;
