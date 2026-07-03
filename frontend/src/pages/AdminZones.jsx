import React, { useEffect, useState } from 'react';
import { zoneApi } from '../services/api';

const AdminZones = () => {
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await zoneApi.list();
      setZones(res.data.data.zones);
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
    setForm({ name: '', code: '', description: '' });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await zoneApi.update(editingId, form);
      } else {
        await zoneApi.create(form);
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (zone) => {
    setEditingId(zone._id);
    setForm({ name: zone.name, code: zone.code, description: zone.description || '' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this zone?')) return;
    try {
      await zoneApi.remove(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleActive = async (zone) => {
    try {
      await zoneApi.update(zone._id, { isActive: !zone.isActive });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-1">
        <div className="bg-white border border-gray-100 rounded-xl p-5 sticky top-20">
          <h3 className="font-semibold mb-3">{editingId ? 'Edit Zone' : 'Create Zone'}</h3>
          {error && <div className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              placeholder="Zone Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <input
              placeholder="Zone Code (e.g. NORTH)"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
        <h1 className="text-2xl font-bold mb-4">Zones</h1>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="space-y-3">
            {zones.map((zone) => (
              <div key={zone._id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {zone.name} <span className="text-xs text-gray-400">({zone.code})</span>
                  </p>
                  <p className="text-sm text-gray-500">{zone.description}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className={zone.isActive ? 'text-green-600' : 'text-gray-400'}>
                    {zone.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <button onClick={() => handleToggleActive(zone)} className="text-brand-600">
                    Toggle
                  </button>
                  <button onClick={() => handleEdit(zone)} className="text-gray-600">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(zone._id)} className="text-red-600">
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

export default AdminZones;
