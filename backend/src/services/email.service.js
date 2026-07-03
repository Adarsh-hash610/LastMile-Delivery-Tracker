const sendEmail = require('../utils/sendEmail');
const { ORDER_STATUS } = require('../constants/orderStatus');

const STATUS_SUBJECTS = {
  [ORDER_STATUS.PENDING]: 'Order Placed Successfully',
  [ORDER_STATUS.PICKED_UP]: 'Your Package Has Been Picked Up',
  [ORDER_STATUS.IN_TRANSIT]: 'Your Package Is In Transit',
  [ORDER_STATUS.OUT_FOR_DELIVERY]: 'Your Package Is Out For Delivery',
  [ORDER_STATUS.DELIVERED]: 'Your Package Has Been Delivered',
  [ORDER_STATUS.FAILED]: 'Delivery Attempt Failed',
  [ORDER_STATUS.RESCHEDULED]: 'Your Delivery Has Been Rescheduled',
};

const buildStatusHtml = (order, status, notes) => `
  <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
    <h2 style="color:#1f2937;">${STATUS_SUBJECTS[status] || 'Order Update'}</h2>
    <p>Hi ${order.pickupAddress.contactName || 'Customer'},</p>
    <p>Your order <strong>${order.orderNumber}</strong> status has been updated to
      <strong>${status.replace(/_/g, ' ')}</strong>.</p>
    ${notes ? `<p>Notes: ${notes}</p>` : ''}
    <table style="width:100%; border-collapse: collapse; margin-top: 12px;">
      <tr><td style="padding:4px 0;color:#6b7280;">From</td><td>${order.pickupAddress.city}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">To</td><td>${order.dropAddress.city}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Total Charge</td><td>₹${order.charge.totalCharge}</td></tr>
    </table>
    <p style="margin-top:16px;">Thank you for using Last Mile Delivery Tracker.</p>
  </div>
`;

const sendOrderStatusEmail = async (order, status, notes = '') => {
  const customerEmail = order.customer && order.customer.email;
  if (!customerEmail) return;

  await sendEmail({
    to: customerEmail,
    subject: `${STATUS_SUBJECTS[status] || 'Order Update'} - ${order.orderNumber}`,
    html: buildStatusHtml(order, status, notes),
  });
};

const sendOrderCreatedEmail = async (order) => sendOrderStatusEmail(order, ORDER_STATUS.PENDING);

const sendRescheduledEmail = async (order, newDate) => {
  const customerEmail = order.customer && order.customer.email;
  if (!customerEmail) return;

  await sendEmail({
    to: customerEmail,
    subject: `Delivery Rescheduled - ${order.orderNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
        <h2 style="color:#1f2937;">Delivery Rescheduled</h2>
        <p>Your order <strong>${order.orderNumber}</strong> has been rescheduled for
          <strong>${new Date(newDate).toDateString()}</strong>.</p>
        <p>A delivery agent will be reassigned for this attempt.</p>
      </div>
    `,
  });
};

module.exports = { sendOrderStatusEmail, sendOrderCreatedEmail, sendRescheduledEmail };
