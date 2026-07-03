import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { orderApi } from '../services/api';
import OrderStatusBadge from '../components/OrderStatusBadge.jsx';
import TrackingTimeline from '../components/TrackingTimeline.jsx';

const OrderTracking = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [newDate, setNewDate] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await orderApi.tracking(id);
      setOrder(res.data.data.order);
      setHistory(res.data.data.history);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleReschedule = async (e) => {
    e.preventDefault();
    setRescheduling(true);
    setError('');
    try {
      await orderApi.reschedule(id, { newDate });
      await load();
      setNewDate('');
    } catch (err) {
      setError(err.message);
    } finally {
      setRescheduling(false);
    }
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error && !order) return <div className="text-red-600">{error}</div>;
  if (!order) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{order.orderNumber}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h3 className="font-semibold mb-2">Pickup</h3>
          <p className="text-sm text-gray-600">{order.pickupAddress.fullAddress}</p>
          <p className="text-sm text-gray-600">
            {order.pickupAddress.city}, {order.pickupAddress.state} - {order.pickupAddress.pincode}
          </p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h3 className="font-semibold mb-2">Drop</h3>
          <p className="text-sm text-gray-600">{order.dropAddress.fullAddress}</p>
          <p className="text-sm text-gray-600">
            {order.dropAddress.city}, {order.dropAddress.state} - {order.dropAddress.pincode}
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="font-semibold mb-2">Charge Breakdown</h3>
        <p className="text-sm text-gray-600">
          Base ₹{order.charge.baseFare} + Weight ₹{order.charge.weightCharge} + COD ₹{order.charge.codCharge} ={' '}
          <strong>₹{order.charge.totalCharge}</strong>
        </p>
      </div>

      {order.status === 'FAILED' && (
        <div className="bg-white border border-purple-100 rounded-xl p-5">
          <h3 className="font-semibold mb-2">Reschedule Delivery</h3>
          <form onSubmit={handleReschedule} className="flex gap-3 items-end">
            <div>
              <label className="block text-sm text-gray-700 mb-1">New delivery date</label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={rescheduling}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-sm font-medium disabled:opacity-60"
            >
              {rescheduling ? 'Rescheduling...' : 'Reschedule'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="font-semibold mb-4">Tracking Timeline</h3>
        <TrackingTimeline history={history} />
      </div>
    </div>
  );
};

export default OrderTracking;
