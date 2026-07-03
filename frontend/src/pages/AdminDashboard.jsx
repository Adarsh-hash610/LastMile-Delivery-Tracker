import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../services/api';

const StatCard = ({ label, value }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-5">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="text-2xl font-bold mt-1">{value}</p>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    orderApi
      .dashboardStats()
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <div className="flex gap-3 text-sm">
          <Link to="/admin/zones" className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-md">
            Zones
          </Link>
          <Link to="/admin/areas" className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-md">
            Areas
          </Link>
          <Link to="/admin/rate-cards" className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-md">
            Rate Cards
          </Link>
          <Link to="/admin/orders" className="px-3 py-2 bg-brand-600 text-white hover:bg-brand-700 rounded-md">
            All Orders
          </Link>
        </div>
      </div>

      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      {stats && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <StatCard label="Total Orders" value={stats.totalOrders} />
            <StatCard label="Delivered Revenue" value={`₹${stats.totalRevenueDelivered}`} />
            <StatCard label="Available Agents" value={stats.availableAgents} />
            <StatCard label="Pending" value={stats.statusBreakdown.PENDING} />
          </div>

          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <h3 className="font-semibold mb-3">Status Breakdown</h3>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(stats.statusBreakdown).map(([status, count]) => (
                <div key={status} className="flex justify-between text-sm border-b py-2">
                  <span className="text-gray-500">{status.replace(/_/g, ' ')}</span>
                  <span className="font-semibold">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
