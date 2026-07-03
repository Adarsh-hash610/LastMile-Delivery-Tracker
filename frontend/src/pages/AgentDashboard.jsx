import React, { useEffect, useState } from 'react';
import { agentApi, orderApi } from '../services/api';
import useAuth from '../hooks/useAuth';
import OrderStatusBadge from '../components/OrderStatusBadge.jsx';

const NEXT_STATUS = {
  PENDING: ['PICKED_UP', 'FAILED'],
  PICKED_UP: ['IN_TRANSIT', 'FAILED'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  RESCHEDULED: ['PICKED_UP', 'FAILED'],
};

const AgentDashboard = () => {
  const { user, setUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await agentApi.myOrders();
      setOrders(res.data.data.orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatusUpdate = async (orderId, status) => {
    const notes = status === 'FAILED' ? window.prompt('Reason for failed delivery:') || '' : '';
    setBusyId(orderId);
    try {
      await orderApi.updateStatus(orderId, { status, notes });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const toggleAvailability = async () => {
    try {
      const res = await agentApi.updateAvailability({ isAvailable: !user.isAvailable });
      setUser(res.data.data.user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Deliveries</h1>
        <button
          onClick={toggleAvailability}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            user.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
          }`}
        >
          {user.isAvailable ? 'Available' : 'Unavailable'} (click to toggle)
        </button>
      </div>

      {error && <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-gray-500">
          No orders assigned to you yet.
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white border border-gray-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">{order.orderNumber}</span>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="text-sm text-gray-500 mb-1">Customer: {order.customer?.name} ({order.customer?.phone})</p>
              <p className="text-sm text-gray-500 mb-3">
                {order.pickupAddress.city} &rarr; {order.dropAddress.city}
              </p>
              <div className="flex gap-2">
                {(NEXT_STATUS[order.status] || []).map((status) => (
                  <button
                    key={status}
                    disabled={busyId === order._id}
                    onClick={() => handleStatusUpdate(order._id, status)}
                    className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-md text-xs font-medium disabled:opacity-60"
                  >
                    Mark {status.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AgentDashboard;
