const Area = require('../models/Area');
const ApiError = require('../utils/ApiError');

/**
 * Detects the zone for a given address by looking up its Area (matched by
 * pincode) in MongoDB and reading the zone assigned to that Area by admin.
 * No zone is ever inferred or hardcoded outside the database.
 */
const detectZoneByPincode = async (pincode) => {
  const area = await Area.findOne({ pincode, isActive: true }).populate('zone');

  if (!area) {
    throw new ApiError(
      422,
      `No serviceable area found for pincode '${pincode}'. Please contact admin to add this area.`
    );
  }

  if (!area.zone || !area.zone.isActive) {
    throw new ApiError(422, `The zone for pincode '${pincode}' is not currently active.`);
  }

  return { area, zone: area.zone };
};

/**
 * Detects zones for both pickup and drop addresses in one call.
 */
const detectPickupAndDropZones = async (pickupPincode, dropPincode) => {
  const [pickup, drop] = await Promise.all([
    detectZoneByPincode(pickupPincode),
    detectZoneByPincode(dropPincode),
  ]);

  return { pickup, drop };
};

module.exports = { detectZoneByPincode, detectPickupAndDropZones };
