const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const RateCard = require('../models/RateCard');

// @route POST /api/rate-cards  @access Private/Admin
const createRateCard = catchAsync(async (req, res) => {
  const {
    orderType,
    zoneRelation,
    fromZone,
    baseFare,
    baseWeightKg,
    perKgRate,
    codChargeType,
    codChargeValue,
    codMinCharge,
  } = req.body;

  const existing = await RateCard.findOne({
    orderType,
    zoneRelation,
    fromZone: fromZone || null,
  });
  if (existing) {
    throw new ApiError(
      409,
      'A rate card already exists for this orderType/zoneRelation/zone combination. Update it instead.'
    );
  }

  const rateCard = await RateCard.create({
    orderType,
    zoneRelation,
    fromZone: fromZone || null,
    baseFare,
    baseWeightKg,
    perKgRate,
    codChargeType,
    codChargeValue,
    codMinCharge,
  });

  res.status(201).json({ success: true, data: { rateCard } });
});

// @route GET /api/rate-cards  @access Private
const getRateCards = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.orderType) filter.orderType = req.query.orderType;
  if (req.query.zoneRelation) filter.zoneRelation = req.query.zoneRelation;
  if (req.query.fromZone) filter.fromZone = req.query.fromZone;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const rateCards = await RateCard.find(filter).populate('fromZone', 'name code').sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { rateCards } });
});

// @route GET /api/rate-cards/:id  @access Private
const getRateCardById = catchAsync(async (req, res) => {
  const rateCard = await RateCard.findById(req.params.id).populate('fromZone', 'name code');
  if (!rateCard) throw new ApiError(404, 'Rate card not found');
  res.status(200).json({ success: true, data: { rateCard } });
});

// @route PUT /api/rate-cards/:id  @access Private/Admin
const updateRateCard = catchAsync(async (req, res) => {
  const rateCard = await RateCard.findById(req.params.id);
  if (!rateCard) throw new ApiError(404, 'Rate card not found');

  const updatable = [
    'baseFare',
    'baseWeightKg',
    'perKgRate',
    'codChargeType',
    'codChargeValue',
    'codMinCharge',
    'isActive',
  ];
  updatable.forEach((field) => {
    if (req.body[field] !== undefined) rateCard[field] = req.body[field];
  });

  await rateCard.save();
  res.status(200).json({ success: true, data: { rateCard } });
});

// @route DELETE /api/rate-cards/:id  @access Private/Admin
const deleteRateCard = catchAsync(async (req, res) => {
  const rateCard = await RateCard.findById(req.params.id);
  if (!rateCard) throw new ApiError(404, 'Rate card not found');

  await rateCard.deleteOne();
  res.status(200).json({ success: true, message: 'Rate card deleted successfully' });
});

module.exports = {
  createRateCard,
  getRateCards,
  getRateCardById,
  updateRateCard,
  deleteRateCard,
};
