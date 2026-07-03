import React, { useEffect, useState } from 'react';
import { areaApi, zoneApi } from '../services/api';

const emptyForm = { name: '', pincode: '', city: '', state: '', zone: '', lat: '', lng: '' };

const AdminAreas = () => {
  const [areas, setAreas] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [areasRes, zonesRes] = await Promise.all([areaApi.list(), zoneApi.list()]);
      setAreas(areasRes.data.data.areas);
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

  const buildPayload = () => ({
    name: form.name,
    pincode: form.pincode,
    city: form.city,
    state: form.state,
    zone: form.zone,
    coordinates: { lat: parseFloat(form.lat), lng: parseFloat(form.lng) },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await areaApi.update(editingId, buildPayload());
      } else {
        await areaApi.create(buildPayload());
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (area) => {
    setEditingId(area._id);
    setForm({
      name: area.name,
      pincode: area.pincode,
      city: area.city,
      state: area.state,
      zone: area.zone?._id || area.zone,
      lat: area.coordinates.lat,
      lng: area.coordinates.lng,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this area?')) return;
    try {
      await areaApi.remove(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-1">
        <div className="bg-white border border-gray-100 rounded-xl p-5 sticky top-20">
          <h3 className="font-semibold mb-3">{editingId ? 'Edit Area' : 'Create Area'}</h3>
          {error && <div className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              placeholder="Area Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="Pincode"
              required
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="City"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="State"
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <select
              required
              value={form.zone}
              onChange={(e) => setForm({ ...form, zone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">Select Zone</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                placeholder="Latitude"
                type="number"
                step="any"
                required
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <input
                placeholder="Longitude"
                type="number"
                step="any"
                required
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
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
        <h1 className="text-2xl font-bold mb-4">Areas</h1>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="space-y-3">
            {areas.map((area) => (
              <div key={area._id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {area.name} <span className="text-xs text-gray-400">({area.pincode})</span>
                  </p>
                  <p className="text-sm text-gray-500">
                    {area.city}, {area.state} &middot; Zone: {area.zone?.name || '-'}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <button onClick={() => handleEdit(area)} className="text-gray-600">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(area._id)} className="text-red-600">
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

export default AdminAreas;
