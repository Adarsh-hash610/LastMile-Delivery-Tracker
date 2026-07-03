const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Area = require('../models/Area');
const Zone = require('../models/Zone');

// @route POST /api/areas  @access Private/Admin
const createArea = catchAsync(async (req, res) => {
  const { name, pincode, city, state, zone, coordinates } = req.body;

  const zoneDoc = await Zone.findById(zone);
  if (!zoneDoc) throw new ApiError(404, 'Referenced zone does not exist');

  const area = await Area.create({ name, pincode, city, state, zone, coordinates });
  res.status(201).json({ success: true, data: { area } });
});

// @route GET /api/areas  @access Private
const getAreas = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.zone) filter.zone = req.query.zone;
  if (req.query.pincode) filter.pincode = req.query.pincode;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const areas = await Area.find(filter).populate('zone', 'name code').sort({ name: 1 });
  res.status(200).json({ success: true, data: { areas } });
});

// @route GET /api/areas/:id  @access Private
const getAreaById = catchAsync(async (req, res) => {
  const area = await Area.findById(req.params.id).populate('zone', 'name code');
  if (!area) throw new ApiError(404, 'Area not found');
  res.status(200).json({ success: true, data: { area } });
});

// @route PUT /api/areas/:id  @access Private/Admin
const updateArea = catchAsync(async (req, res) => {
  const { name, pincode, city, state, zone, coordinates, isActive } = req.body;

  const area = await Area.findById(req.params.id);
  if (!area) throw new ApiError(404, 'Area not found');

  if (zone) {
    const zoneDoc = await Zone.findById(zone);
    if (!zoneDoc) throw new ApiError(404, 'Referenced zone does not exist');
    area.zone = zone;
  }

  if (name !== undefined) area.name = name;
  if (pincode !== undefined) area.pincode = pincode;
  if (city !== undefined) area.city = city;
  if (state !== undefined) area.state = state;
  if (coordinates !== undefined) area.coordinates = coordinates;
  if (isActive !== undefined) area.isActive = isActive;

  await area.save();
  res.status(200).json({ success: true, data: { area } });
});

// @route DELETE /api/areas/:id  @access Private/Admin
const deleteArea = catchAsync(async (req, res) => {
  const area = await Area.findById(req.params.id);
  if (!area) throw new ApiError(404, 'Area not found');

  await area.deleteOne();
  res.status(200).json({ success: true, message: 'Area deleted successfully' });
});

module.exports = { createArea, getAreas, getAreaById, updateArea, deleteArea };
