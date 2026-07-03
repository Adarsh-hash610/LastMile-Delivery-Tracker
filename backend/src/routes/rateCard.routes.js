const express = require('express');
const {
  createRateCard,
  getRateCards,
  getRateCardById,
  updateRateCard,
  deleteRateCard,
} = require('../controllers/rateCard.controller');
const { rateCardValidator } = require('../validators/rateCard.validator');
const validateRequest = require('../middleware/validateRequest');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect);

router.get('/', getRateCards);
router.get('/:id', getRateCardById);
router.post('/', restrictTo(ROLES.ADMIN), rateCardValidator, validateRequest, createRateCard);
router.put('/:id', restrictTo(ROLES.ADMIN), updateRateCard);
router.delete('/:id', restrictTo(ROLES.ADMIN), deleteRateCard);

module.exports = router;
