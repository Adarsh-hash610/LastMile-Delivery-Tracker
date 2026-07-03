const { body } = require('express-validator');

const zoneValidator = [
  body('name').trim().notEmpty().withMessage('Zone name is required'),
  body('code').trim().notEmpty().withMessage('Zone code is required'),
  body('description').optional().trim(),
];

module.exports = { zoneValidator };
