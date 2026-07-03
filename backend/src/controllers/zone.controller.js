const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Zone = require('../models/Zone');

// @route POST /api/zones  @access Private/Admin
const createZone = catchAsync(async (req, res) => {
  const { name, code, description } = req.body;

  const existing = await Zone.findOne({ $or: [{ name }, { code: code.toUpperCase() }] });
  if (existing) {
    throw new ApiError(409, 'A zone with this name or code already exists');
  }

  const zone = await Zone.create({ name, code, description });
  res.status(201).json({ success: true, data: { zone } });
});

// @route GET /api/zones  @access Private
const getZones = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const zones = await Zone.find(filter).sort({ name: 1 });
  res.status(200).json({ success: true, data: { zones } });
});

// @route GET /api/zones/:id  @access Private
const getZoneById = catchAsync(async (req, res) => {
  const zone = await Zone.findById(req.params.id);
  if (!zone) throw new ApiError(404, 'Zone not found');
  res.status(200).json({ success: true, data: { zone } });
});

// @route PUT /api/zones/:id  @access Private/Admin
const updateZone = catchAsync(async (req, res) => {
  const { name, code, description, isActive } = req.body;

  const zone = await Zone.findById(req.params.id);
  if (!zone) throw new ApiError(404, 'Zone not found');

  if (name !== undefined) zone.name = name;
  if (code !== undefined) zone.code = code;
  if (description !== undefined) zone.description = description;
  if (isActive !== undefined) zone.isActive = isActive;

  await zone.save();
  res.status(200).json({ success: true, data: { zone } });
});

// @route DELETE /api/zones/:id  @access Private/Admin
const deleteZone = catchAsync(async (req, res) => {
  const zone = await Zone.findById(req.params.id);
  if (!zone) throw new ApiError(404, 'Zone not found');

  await zone.deleteOne();
  res.status(200).json({ success: true, message: 'Zone deleted successfully' });
});

module.exports = { createZone, getZones, getZoneById, updateZone, deleteZone };
