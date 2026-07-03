const mongoose = require('mongoose');
const { ORDER_TYPE, ZONE_RELATION } = require('../constants/orderStatus');

/**
 * A RateCard defines the pricing for a given (orderType, zoneRelation) pair,
 * optionally scoped to a specific pickup zone. Global cards (fromZone = null)
 * act as the fallback if no zone-specific card exists.
 */
const rateCardSchema = new mongoose.Schema(
  {
    orderType: {
      type: String,
      enum: Object.values(ORDER_TYPE),
      required: true,
    },
    zoneRelation: {
      type: String,
      enum: Object.values(ZONE_RELATION),
      required: true,
    },
    fromZone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      default: null, // null => applies to any pickup zone (fallback rate card)
    },
    baseFare: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    baseWeightKg: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
      // First `baseWeightKg` kg are covered by baseFare
    },
    perKgRate: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      // Rate charged per kg above baseWeightKg
    },
    codChargeType: {
      type: String,
      enum: ['FLAT', 'PERCENTAGE'],
      default: 'FLAT',
    },
    codChargeValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    codMinCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

rateCardSchema.index(
  { orderType: 1, zoneRelation: 1, fromZone: 1 },
  { unique: true }
);

module.exports = mongoose.model('RateCard', rateCardSchema);
