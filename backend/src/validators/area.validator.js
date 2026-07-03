const { body } = require('express-validator');

const areaValidator = [
  body('name').trim().notEmpty().withMessage('Area name is required'),
  body('pincode').trim().notEmpty().withMessage('Pincode is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('zone').isMongoId().withMessage('Valid zone id is required'),
  body('coordinates.lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
  body('coordinates.lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
];

module.exports = { areaValidator };
