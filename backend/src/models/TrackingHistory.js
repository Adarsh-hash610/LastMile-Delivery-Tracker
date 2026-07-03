const mongoose = require('mongoose');
const { ORDER_STATUS } = require('../constants/orderStatus');

/**
 * Every status change creates a NEW immutable document here.
 * Existing tracking history documents are never updated or deleted,
 * which is what gives us a reliable, append-only audit trail.
 */
const trackingHistorySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedByRole: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent any accidental mutation of history documents after creation.
trackingHistorySchema.pre('findOneAndUpdate', function blockUpdate(next) {
  next(new Error('TrackingHistory documents are immutable and cannot be updated.'));
});

module.exports = mongoose.model('TrackingHistory', trackingHistorySchema);
