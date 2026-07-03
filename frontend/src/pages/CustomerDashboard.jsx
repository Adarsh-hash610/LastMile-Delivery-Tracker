import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../services/api';
import OrderStatusBadge from '../components/OrderStatusBadge.jsx';

const CustomerDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await orderApi.list();
      setOrders(res.data.data.orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleConfirm = async (id) => {
    try {
      await orderApi.confirm(id);
      loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Orders</h1>
        <Link
          to="/customer/new-order"
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md text-sm font-medium"
        >
          + New Order
        </Link>
      </div>

      {error && <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-gray-500">
          No orders yet. Create your first delivery order.
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">{order.orderNumber}</span>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="text-sm text-gray-500 mb-3">
                {order.pickupAddress.city} &rarr; {order.dropAddress.city} &middot; ₹
                {order.charge.totalCharge}
              </p>
              <div className="flex items-center gap-3 text-sm">
                <Link to={`/customer/orders/${order._id}`} className="text-brand-600 font-medium">
                  View Tracking
                </Link>
                {!order.isConfirmed && (
                  <button onClick={() => handleConfirm(order._id)} className="text-green-600 font-medium">
                    Confirm Order
                  </button>
                )}
                {order.status === 'FAILED' && (
                  <Link to={`/customer/orders/${order._id}`} className="text-purple-600 font-medium">
                    Reschedule
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
