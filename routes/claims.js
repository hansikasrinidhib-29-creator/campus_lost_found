const express = require('express');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Submit a claim
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const itemId = String(req.body.itemId || '');
    const message = String(req.body.message || '').trim();
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (item.status === 'resolved') return res.status(400).json({ error: 'This item is already resolved' });
    if (item.reporter.equals(req.user._id)) return res.status(400).json({ error: 'You cannot claim your own listing' });
    if (await Claim.findOne({ item: item._id, claimant: req.user._id })) {
      return res.status(409).json({ error: 'You have already submitted a claim for this item' });
    }
    const claim = await Claim.create({ item: item._id, claimant: req.user._id, message });
    res.status(201).json({ claim });
  } catch (err) { next(err); }
});

// Claims I submitted
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate('item', 'name type status image');
    res.json({ claims });
  } catch (err) { next(err); }
});

// Claims received on my listings
router.get('/received', requireAuth, async (req, res, next) => {
  try {
    const mine = await Item.find({ reporter: req.user._id }).select('_id');
    const claims = await Claim.find({ item: { $in: mine.map(i => i._id) } })
      .sort({ createdAt: -1 })
      .populate('item', 'name type status')
      .populate('claimant', 'name email');
    res.json({ claims });
  } catch (err) { next(err); }
});

// Approve or reject (listing owner or admin)
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const status = String(req.body.status || '');
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved or rejected' });
    }
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    const item = await Item.findById(claim.item);
    if (!item) return res.status(404).json({ error: 'Item no longer exists' });
    if (!item.reporter.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the listing owner or an admin can review claims' });
    }
    if (claim.status !== 'pending') return res.status(400).json({ error: 'This claim has already been reviewed' });

    claim.status = status;
    await claim.save();
    if (status === 'approved') {
      item.status = 'resolved';
      await item.save();
      await Claim.updateMany({ item: item._id, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected' });
    }
    res.json({ claim });
  } catch (err) { next(err); }
});

// Withdraw my own pending claim
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    if (!claim.claimant.equals(req.user._id)) return res.status(403).json({ error: 'Not your claim' });
    if (claim.status !== 'pending') return res.status(400).json({ error: 'Only pending claims can be withdrawn' });
    await claim.deleteOne();
    res.json({ message: 'Claim withdrawn' });
  } catch (err) { next(err); }
});

module.exports = router;
