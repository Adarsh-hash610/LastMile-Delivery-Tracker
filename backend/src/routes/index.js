const express = require('express');

const authRoutes = require('./auth.routes');
const zoneRoutes = require('./zone.routes');
const areaRoutes = require('./area.routes');
const rateCardRoutes = require('./rateCard.routes');
const orderRoutes = require('./order.routes');
const agentRoutes = require('./agent.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/zones', zoneRoutes);
router.use('/areas', areaRoutes);
router.use('/rate-cards', rateCardRoutes);
router.use('/orders', orderRoutes);
router.use('/agents', agentRoutes);
router.use('/admin', adminRoutes);

router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is healthy', timestamp: new Date().toISOString() });
});

module.exports = router;
