const { body } = require('express-validator');
const { ORDER_TYPE, ZONE_RELATION } = require('../constants/orderStatus');

const rateCardValidator = [
  body('orderType').isIn(Object.values(ORDER_TYPE)).withMessage('Valid orderType is required'),
  body('zoneRelation')
    .isIn(Object.values(ZONE_RELATION))
    .withMessage('Valid zoneRelation is required'),
  body('fromZone').optional({ nullable: true }).isMongoId().withMessage('fromZone must be a valid zone id'),
  body('baseFare').isFloat({ min: 0 }).withMessage('baseFare must be a non-negative number'),
  body('baseWeightKg').isFloat({ min: 0 }).withMessage('baseWeightKg must be a non-negative number'),
  body('perKgRate').isFloat({ min: 0 }).withMessage('perKgRate must be a non-negative number'),
  body('codChargeType').optional().isIn(['FLAT', 'PERCENTAGE']),
  body('codChargeValue').optional().isFloat({ min: 0 }),
  body('codMinCharge').optional().isFloat({ min: 0 }),
];

module.exports = { rateCardValidator };
