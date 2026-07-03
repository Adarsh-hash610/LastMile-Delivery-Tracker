import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderApi } from '../services/api';

const emptyAddress = {
  fullAddress: '',
  pincode: '',
  city: '',
  state: '',
  contactName: '',
  contactPhone: '',
  coordinates: { lat: '', lng: '' },
};

// IMPORTANT: this must live OUTSIDE the CreateOrder component. Defining it
// inside CreateOrder's function body would make React treat it as a brand
// new component type on every keystroke-triggered re-render, unmounting
// and remounting the <input> DOM nodes each time -- which is what causes
// the "have to click into the box after every character" bug.
const AddressForm = ({ title, address, onFieldChange, onCoordChange }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-5">
    <h3 className="font-semibold mb-3">{title}</h3>
    <div className="grid grid-cols-2 gap-3">
      <input
        placeholder="Full Address"
        className="col-span-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.fullAddress}
        onChange={(e) => onFieldChange('fullAddress', e.target.value)}
      />
      <input
        placeholder="Pincode"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.pincode}
        onChange={(e) => onFieldChange('pincode', e.target.value)}
      />
      <input
        placeholder="City"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.city}
        onChange={(e) => onFieldChange('city', e.target.value)}
      />
      <input
        placeholder="State"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.state}
        onChange={(e) => onFieldChange('state', e.target.value)}
      />
      <input
        placeholder="Contact Name"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.contactName}
        onChange={(e) => onFieldChange('contactName', e.target.value)}
      />
      <input
        placeholder="Contact Phone"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.contactPhone}
        onChange={(e) => onFieldChange('contactPhone', e.target.value)}
      />
      <input
        placeholder="Latitude"
        type="number"
        step="any"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.coordinates.lat}
        onChange={(e) => onCoordChange('lat', e.target.value)}
      />
      <input
        placeholder="Longitude"
        type="number"
        step="any"
        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        value={address.coordinates.lng}
        onChange={(e) => onCoordChange('lng', e.target.value)}
      />
    </div>
  </div>
);

const CreateOrder = () => {
  const navigate = useNavigate();
  const [pickupAddress, setPickupAddress] = useState({ ...emptyAddress });
  const [dropAddress, setDropAddress] = useState({ ...emptyAddress });
  const [packageDetails, setPackageDetails] = useState({
    length: '',
    breadth: '',
    height: '',
    actualWeight: '',
    description: '',
  });
  const [orderType, setOrderType] = useState('B2C');
  const [paymentType, setPaymentType] = useState('PREPAID');

  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePickupFieldChange = (field, value) => {
    setPickupAddress((prev) => ({ ...prev, [field]: value }));
  };
  const handlePickupCoordChange = (axis, value) => {
    setPickupAddress((prev) => ({ ...prev, coordinates: { ...prev.coordinates, [axis]: value } }));
  };
  const handleDropFieldChange = (field, value) => {
    setDropAddress((prev) => ({ ...prev, [field]: value }));
  };
  const handleDropCoordChange = (axis, value) => {
    setDropAddress((prev) => ({ ...prev, coordinates: { ...prev.coordinates, [axis]: value } }));
  };

  const buildPayload = () => ({
    pickupAddress: {
      ...pickupAddress,
      coordinates: {
        lat: parseFloat(pickupAddress.coordinates.lat),
        lng: parseFloat(pickupAddress.coordinates.lng),
      },
    },
    dropAddress: {
      ...dropAddress,
      coordinates: {
        lat: parseFloat(dropAddress.coordinates.lat),
        lng: parseFloat(dropAddress.coordinates.lng),
      },
    },
    packageDetails: {
      length: parseFloat(packageDetails.length),
      breadth: parseFloat(packageDetails.breadth),
      height: parseFloat(packageDetails.height),
      actualWeight: parseFloat(packageDetails.actualWeight),
      description: packageDetails.description,
    },
    orderType,
    paymentType,
  });

  const handleGetQuote = async () => {
    setError('');
    setQuoting(true);
    setQuote(null);
    try {
      const res = await orderApi.quote(buildPayload());
      setQuote(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setQuoting(false);
    }
  };

  const handleCreateOrder = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await orderApi.create(buildPayload());
      navigate(`/customer/orders/${res.data.data.order._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold">Create New Order</h1>

      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      <AddressForm
        title="Pickup Address"
        address={pickupAddress}
        onFieldChange={handlePickupFieldChange}
        onCoordChange={handlePickupCoordChange}
      />
      <AddressForm
        title="Drop Address"
        address={dropAddress}
        onFieldChange={handleDropFieldChange}
        onCoordChange={handleDropCoordChange}
      />

      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="font-semibold mb-3">Package Details</h3>
        <div className="grid grid-cols-2 gap-3">
          <input
            placeholder="Length (cm)"
            type="number"
            step="any"
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={packageDetails.length}
            onChange={(e) => setPackageDetails({ ...packageDetails, length: e.target.value })}
          />
          <input
            placeholder="Breadth (cm)"
            type="number"
            step="any"
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={packageDetails.breadth}
            onChange={(e) => setPackageDetails({ ...packageDetails, breadth: e.target.value })}
          />
          <input
            placeholder="Height (cm)"
            type="number"
            step="any"
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={packageDetails.height}
            onChange={(e) => setPackageDetails({ ...packageDetails, height: e.target.value })}
          />
          <input
            placeholder="Actual Weight (kg)"
            type="number"
            step="any"
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={packageDetails.actualWeight}
            onChange={(e) => setPackageDetails({ ...packageDetails, actualWeight: e.target.value })}
          />
          <input
            placeholder="Description (optional)"
            className="col-span-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={packageDetails.description}
            onChange={(e) => setPackageDetails({ ...packageDetails, description: e.target.value })}
          />
        </div>

        <div className="flex gap-6 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Order Type</label>
            <select
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              value={orderType}
              onChange={(e) => setOrderType(e.target.value)}
            >
              <option value="B2C">B2C</option>
              <option value="B2B">B2B</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type</label>
            <select
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
            >
              <option value="PREPAID">Prepaid</option>
              <option value="COD">COD</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleGetQuote}
          disabled={quoting}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md text-sm font-medium disabled:opacity-60"
        >
          {quoting ? 'Calculating...' : 'Get Delivery Charge'}
        </button>
        {quote && (
          <button
            onClick={handleCreateOrder}
            disabled={submitting}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md text-sm font-medium disabled:opacity-60"
          >
            {submitting ? 'Placing Order...' : 'Confirm & Place Order'}
          </button>
        )}
      </div>

      {quote && (
        <div className="bg-white border border-brand-100 rounded-xl p-5">
          <h3 className="font-semibold mb-2">Delivery Charge Estimate</h3>
          <p className="text-sm text-gray-600 mb-1">
            Zone: {quote.pickupZone.name} &rarr; {quote.dropZone.name} ({quote.zoneRelation.replace('_', ' ')})
          </p>
          <p className="text-sm text-gray-600 mb-1">
            Volumetric Weight: {quote.volumetricWeight} kg | Chargeable Weight: {quote.chargeableWeight} kg
          </p>
          <table className="text-sm mt-3 w-full">
            <tbody>
              <tr>
                <td className="text-gray-500 py-1">Base Fare</td>
                <td className="text-right">₹{quote.charge.baseFare}</td>
              </tr>
              <tr>
                <td className="text-gray-500 py-1">Weight Charge</td>
                <td className="text-right">₹{quote.charge.weightCharge}</td>
              </tr>
              <tr>
                <td className="text-gray-500 py-1">COD Charge</td>
                <td className="text-right">₹{quote.charge.codCharge}</td>
              </tr>
              <tr className="font-semibold border-t">
                <td className="py-1">Total</td>
                <td className="text-right">₹{quote.charge.totalCharge}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CreateOrder;
