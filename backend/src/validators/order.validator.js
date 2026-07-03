const { body } = require('express-validator');
const { ORDER_TYPE, PAYMENT_TYPE } = require('../constants/orderStatus');

const addressValidator = (prefix) => [
  body(`${prefix}.fullAddress`).trim().notEmpty().withMessage(`${prefix}.fullAddress is required`),
  body(`${prefix}.pincode`).trim().notEmpty().withMessage(`${prefix}.pincode is required`),
  body(`${prefix}.city`).trim().notEmpty().withMessage(`${prefix}.city is required`),
  body(`${prefix}.state`).trim().notEmpty().withMessage(`${prefix}.state is required`),
  body(`${prefix}.contactName`).trim().notEmpty().withMessage(`${prefix}.contactName is required`),
  body(`${prefix}.contactPhone`).trim().notEmpty().withMessage(`${prefix}.contactPhone is required`),
  body(`${prefix}.coordinates.lat`).isFloat({ min: -90, max: 90 }),
  body(`${prefix}.coordinates.lng`).isFloat({ min: -180, max: 180 }),
];

const createOrderValidator = [
  ...addressValidator('pickupAddress'),
  ...addressValidator('dropAddress'),
  body('packageDetails.length').isFloat({ min: 0.1 }).withMessage('length must be > 0'),
  body('packageDetails.breadth').isFloat({ min: 0.1 }).withMessage('breadth must be > 0'),
  body('packageDetails.height').isFloat({ min: 0.1 }).withMessage('height must be > 0'),
  body('packageDetails.actualWeight').isFloat({ min: 0.01 }).withMessage('actualWeight must be > 0'),
  body('orderType').isIn(Object.values(ORDER_TYPE)).withMessage('Valid orderType is required'),
  body('paymentType').isIn(Object.values(PAYMENT_TYPE)).withMessage('Valid paymentType is required'),
  body('customerId').optional().isMongoId(),
];

const updateStatusValidator = [
  body('status').notEmpty().withMessage('status is required'),
  body('notes').optional().trim(),
];

const rescheduleValidator = [
  body('newDate').isISO8601().withMessage('A valid newDate (ISO 8601) is required'),
];

const assignAgentValidator = [
  body('agentId').isMongoId().withMessage('Valid agentId is required'),
];

module.exports = {
  createOrderValidator,
  updateStatusValidator,
  rescheduleValidator,
  assignAgentValidator,
};
