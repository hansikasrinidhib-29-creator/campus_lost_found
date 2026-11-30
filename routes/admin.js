const express = require('express');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', async (req, res, next) => {
  try {
    const [users, items, lost, found, resolved, pendingClaims, byCategory] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Item.countDocuments({ status: 'resolved' }),
      Claim.countDocuments({ status: 'pending' }),
      Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }])
    ]);
    res.json({ users, items, lost, found, resolved, open: items - resolved, pendingClaims, byCategory });
  } catch (err) { next(err); }
});

router.get('/claims', async (req, res, next) => {
  try {
    const claims = await Claim.find().sort({ createdAt: -1 }).limit(200)
      .populate('item', 'name type status')
      .populate('claimant', 'name email');
    res.json({ claims });
  } catch (err) { next(err); }
});

router.get('/users', async (req, res, next) => {
  try {
    res.json({ users: await User.find().sort({ createdAt: -1 }) });
  } catch (err) { next(err); }
});

module.exports = router;
