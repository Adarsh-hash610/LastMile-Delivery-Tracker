const mongoose = require('mongoose');
const { ORDER_STATUS, ORDER_TYPE, PAYMENT_TYPE, ZONE_RELATION } = require('../constants/orderStatus');

const addressSubSchema = new mongoose.Schema(
  {
    fullAddress: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    area: { type: mongoose.Schema.Types.ObjectId, ref: 'Area', required: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  },
  { _id: false }
);

const packageDetailsSchema = new mongoose.Schema(
  {
    length: { type: Number, required: true, min: 0.1 }, // cm
    breadth: { type: Number, required: true, min: 0.1 }, // cm
    height: { type: Number, required: true, min: 0.1 }, // cm
    actualWeight: { type: Number, required: true, min: 0.01 }, // kg
    volumetricWeight: { type: Number, required: true, min: 0 }, // kg, computed
    chargeableWeight: { type: Number, required: true, min: 0 }, // kg, computed
    description: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const chargeBreakdownSchema = new mongoose.Schema(
  {
    baseFare: { type: Number, required: true, default: 0 },
    weightCharge: { type: Number, required: true, default: 0 },
    codCharge: { type: Number, required: true, default: 0 },
    totalCharge: { type: Number, required: true, default: 0 },
    rateCard: { type: mongoose.Schema.Types.ObjectId, ref: 'RateCard' },
    zoneRelation: { type: String, enum: Object.values(ZONE_RELATION) },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pickupAddress: {
      type: addressSubSchema,
      required: true,
    },
    dropAddress: {
      type: addressSubSchema,
      required: true,
    },
    packageDetails: {
      type: packageDetailsSchema,
      required: true,
    },
    orderType: {
      type: String,
      enum: Object.values(ORDER_TYPE),
      required: true,
    },
    paymentType: {
      type: String,
      enum: Object.values(PAYMENT_TYPE),
      required: true,
    },
    charge: {
      type: chargeBreakdownSchema,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isConfirmed: {
      type: Boolean,
      default: false,
    },
    failureReason: {
      type: String,
      default: null,
    },
    rescheduledDate: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1 });
orderSchema.index({ 'pickupAddress.zone': 1 });
orderSchema.index({ 'dropAddress.zone': 1 });
orderSchema.index({ assignedAgent: 1 });

module.exports = mongoose.model('Order', orderSchema);
