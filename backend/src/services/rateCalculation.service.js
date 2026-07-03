const RateCard = require('../models/RateCard');
const ApiError = require('../utils/ApiError');
const { ZONE_RELATION } = require('../constants/orderStatus');

/**
 * Volumetric weight (kg) = (L x B x H in cm) / 5000
 */
const calculateVolumetricWeight = ({ length, breadth, height }) => {
  const volumetric = (length * breadth * height) / 5000;
  return Math.round(volumetric * 100) / 100;
};

/**
 * Chargeable weight = higher of actual vs volumetric weight.
 */
const calculateChargeableWeight = (actualWeight, volumetricWeight) => {
  return Math.max(actualWeight, volumetricWeight);
};

/**
 * Determines whether an order is intra-zone (pickup zone === drop zone)
 * or inter-zone (different zones).
 */
const determineZoneRelation = (pickupZoneId, dropZoneId) => {
  return String(pickupZoneId) === String(dropZoneId)
    ? ZONE_RELATION.INTRA_ZONE
    : ZONE_RELATION.INTER_ZONE;
};

/**
 * Looks up the correct RateCard from MongoDB. Prefers a rate card scoped
 * to the specific pickup zone; falls back to a global card (fromZone: null)
 * for the same orderType + zoneRelation if no zone-specific card exists.
 * Never hardcodes pricing values.
 */
const findRateCard = async ({ orderType, zoneRelation, pickupZoneId }) => {
  let rateCard = await RateCard.findOne({
    orderType,
    zoneRelation,
    fromZone: pickupZoneId,
    isActive: true,
  });

  if (!rateCard) {
    rateCard = await RateCard.findOne({
      orderType,
      zoneRelation,
      fromZone: null,
      isActive: true,
    });
  }

  if (!rateCard) {
    throw new ApiError(
      422,
      `No active rate card configured for orderType=${orderType}, zoneRelation=${zoneRelation}. Please contact admin to configure pricing.`
    );
  }

  return rateCard;
};

/**
 * Applies COD surcharge on top of the base + weight charge, according to
 * the rate card's configured charge type (FLAT or PERCENTAGE) and minimum.
 */
const calculateCodCharge = (rateCard, subtotal, paymentType) => {
  if (paymentType !== 'COD') return 0;

  let codCharge = 0;
  if (rateCard.codChargeType === 'PERCENTAGE') {
    codCharge = (subtotal * rateCard.codChargeValue) / 100;
  } else {
    codCharge = rateCard.codChargeValue;
  }

  codCharge = Math.max(codCharge, rateCard.codMinCharge || 0);
  return Math.round(codCharge * 100) / 100;
};

/**
 * Full rate calculation pipeline. Everything (rates, base fare, per-kg rate,
 * COD surcharge) is fetched from MongoDB RateCard documents -- nothing here
 * is hardcoded.
 */
const calculateOrderCharge = async ({
  packageDetails,
  orderType,
  paymentType,
  pickupZoneId,
  dropZoneId,
}) => {
  const volumetricWeight = calculateVolumetricWeight(packageDetails);
  const chargeableWeight = calculateChargeableWeight(
    packageDetails.actualWeight,
    volumetricWeight
  );

  const zoneRelation = determineZoneRelation(pickupZoneId, dropZoneId);

  const rateCard = await findRateCard({ orderType, zoneRelation, pickupZoneId });

  const extraWeight = Math.max(0, chargeableWeight - rateCard.baseWeightKg);
  const weightCharge = Math.round(extraWeight * rateCard.perKgRate * 100) / 100;

  const subtotal = rateCard.baseFare + weightCharge;
  const codCharge = calculateCodCharge(rateCard, subtotal, paymentType);

  const totalCharge = Math.round((subtotal + codCharge) * 100) / 100;

  return {
    volumetricWeight,
    chargeableWeight,
    zoneRelation,
    charge: {
      baseFare: rateCard.baseFare,
      weightCharge,
      codCharge,
      totalCharge,
      rateCard: rateCard._id,
      zoneRelation,
    },
  };
};

module.exports = {
  calculateVolumetricWeight,
  calculateChargeableWeight,
  determineZoneRelation,
  findRateCard,
  calculateCodCharge,
  calculateOrderCharge,
};
