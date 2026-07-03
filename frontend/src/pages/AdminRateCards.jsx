import React, { useEffect, useState } from 'react';
import { rateCardApi, zoneApi } from '../services/api';

const emptyForm = {
  orderType: 'B2C',
  zoneRelation: 'INTRA_ZONE',
  fromZone: '',
  baseFare: '',
  baseWeightKg: '',
  perKgRate: '',
  codChargeType: 'FLAT',
  codChargeValue: '',
  codMinCharge: '',
};

const AdminRateCards = () => {
  const [rateCards, setRateCards] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [rcRes, zonesRes] = await Promise.all([rateCardApi.list(), zoneApi.list()]);
      setRateCards(rcRes.data.data.rateCards);
      setZones(zonesRes.data.data.zones);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const buildCreatePayload = () => ({
    orderType: form.orderType,
    zoneRelation: form.zoneRelation,
    fromZone: form.fromZone || null,
    baseFare: parseFloat(form.baseFare),
    baseWeightKg: parseFloat(form.baseWeightKg),
    perKgRate: parseFloat(form.perKgRate),
    codChargeType: form.codChargeType,
    codChargeValue: parseFloat(form.codChargeValue || 0),
    codMinCharge: parseFloat(form.codMinCharge || 0),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await rateCardApi.update(editingId, buildCreatePayload());
      } else {
        await rateCardApi.create(buildCreatePayload());
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (rc) => {
    setEditingId(rc._id);
    setForm({
      orderType: rc.orderType,
      zoneRelation: rc.zoneRelation,
      fromZone: rc.fromZone?._id || '',
      baseFare: rc.baseFare,
      baseWeightKg: rc.baseWeightKg,
      perKgRate: rc.perKgRate,
      codChargeType: rc.codChargeType,
      codChargeValue: rc.codChargeValue,
      codMinCharge: rc.codMinCharge,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this rate card?')) return;
    try {
      await rateCardApi.remove(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-1">
        <div className="bg-white border border-gray-100 rounded-xl p-5 sticky top-20">
          <h3 className="font-semibold mb-3">{editingId ? 'Edit Rate Card' : 'Create Rate Card'}</h3>
          {error && <div className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-3">
            <select
              value={form.orderType}
              onChange={(e) => setForm({ ...form, orderType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="B2C">B2C</option>
              <option value="B2B">B2B</option>
            </select>
            <select
              value={form.zoneRelation}
              onChange={(e) => setForm({ ...form, zoneRelation: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="INTRA_ZONE">Intra Zone</option>
              <option value="INTER_ZONE">Inter Zone</option>
            </select>
            <select
              value={form.fromZone}
              onChange={(e) => setForm({ ...form, fromZone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              disabled={!!editingId}
            >
              <option value="">Global (any pickup zone)</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Base Fare (₹)"
              type="number"
              step="any"
              required
              value={form.baseFare}
              onChange={(e) => setForm({ ...form, baseFare: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="Base Weight (kg, covered by base fare)"
              type="number"
              step="any"
              required
              value={form.baseWeightKg}
              onChange={(e) => setForm({ ...form, baseWeightKg: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="Per Kg Rate (₹, above base weight)"
              type="number"
              step="any"
              required
              value={form.perKgRate}
              onChange={(e) => setForm({ ...form, perKgRate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <select
              value={form.codChargeType}
              onChange={(e) => setForm({ ...form, codChargeType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="FLAT">COD Flat Charge</option>
              <option value="PERCENTAGE">COD Percentage Charge</option>
            </select>
            <input
              placeholder="COD Charge Value"
              type="number"
              step="any"
              value={form.codChargeValue}
              onChange={(e) => setForm({ ...form, codChargeValue: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="COD Minimum Charge"
              type="number"
              step="any"
              value={form.codMinCharge}
              onChange={(e) => setForm({ ...form, codMinCharge: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md text-sm">
                {editingId ? 'Update' : 'Create'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="px-3 py-2 bg-gray-100 rounded-md text-sm">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="col-span-2">
        <h1 className="text-2xl font-bold mb-4">Rate Cards</h1>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="space-y-3">
            {rateCards.map((rc) => (
              <div key={rc._id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {rc.orderType} &middot; {rc.zoneRelation.replace('_', ' ')}{' '}
                    <span className="text-xs text-gray-400">({rc.fromZone ? rc.fromZone.name : 'Global'})</span>
                  </p>
                  <p className="text-sm text-gray-500">
                    Base ₹{rc.baseFare} (up to {rc.baseWeightKg}kg) + ₹{rc.perKgRate}/kg &middot; COD:{' '}
                    {rc.codChargeType === 'PERCENTAGE' ? `${rc.codChargeValue}%` : `₹${rc.codChargeValue}`} (min ₹
                    {rc.codMinCharge})
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <button onClick={() => handleEdit(rc)} className="text-gray-600">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(rc._id)} className="text-red-600">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminRateCards;
