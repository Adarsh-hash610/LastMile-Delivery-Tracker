import React, { useEffect, useState } from 'react';
import { orderApi, agentApi } from '../services/api';
import OrderStatusBadge from '../components/OrderStatusBadge.jsx';

const STATUS_OPTIONS = ['PENDING', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RESCHEDULED'];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filters, setFilters] = useState({ status: '', agent: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.agent) params.agent = filters.agent;

      const [ordersRes, agentsRes] = await Promise.all([orderApi.list(params), agentApi.listAll()]);
      setOrders(ordersRes.data.data.orders);
      setAgents(agentsRes.data.data.agents);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const handleAssign = async (orderId, agentId) => {
    if (!agentId) return;
    setBusyOrderId(orderId);
    try {
      await orderApi.assignAgent(orderId, { agentId });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleAutoAssign = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      await orderApi.autoAssign(orderId, {});
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleOverrideStatus = async (orderId, status) => {
    if (!status) return;
    setBusyOrderId(orderId);
    try {
      await orderApi.updateStatus(orderId, { status, notes: 'Overridden by admin' });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">All Orders</h1>

      <div className="flex gap-3 mb-4">
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <select
          value={filters.agent}
          onChange={(e) => setFilters({ ...filters, agent: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="">All Agents</option>
          {agents.map((a) => (
            <option key={a._id} value={a._id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="overflow-x-auto bg-white border border-gray-100 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="p-3">Order #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Route</th>
                <th className="p-3">Status</th>
                <th className="p-3">Agent</th>
                <th className="p-3">Charge</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id} className="border-t">
                  <td className="p-3 font-medium">{order.orderNumber}</td>
                  <td className="p-3">{order.customer?.name}</td>
                  <td className="p-3">
                    {order.pickupAddress.zone?.name} &rarr; {order.dropAddress.zone?.name}
                  </td>
                  <td className="p-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="p-3">{order.assignedAgent?.name || '-'}</td>
                  <td className="p-3">₹{order.charge.totalCharge}</td>
                  <td className="p-3 space-y-1">
                    <select
                      disabled={busyOrderId === order._id}
                      defaultValue=""
                      onChange={(e) => handleAssign(order._id, e.target.value)}
                      className="block w-full px-2 py-1 border border-gray-300 rounded text-xs"
                    >
                      <option value="">Assign Agent...</option>
                      {agents.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name} ({a.activeOrderCount} active)
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={busyOrderId === order._id}
                      onClick={() => handleAutoAssign(order._id)}
                      className="block w-full px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-xs"
                    >
                      Auto Assign
                    </button>
                    <select
                      disabled={busyOrderId === order._id}
                      defaultValue=""
                      onChange={(e) => handleOverrideStatus(order._id, e.target.value)}
                      className="block w-full px-2 py-1 border border-gray-300 rounded text-xs"
                    >
                      <option value="">Override Status...</option>
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
