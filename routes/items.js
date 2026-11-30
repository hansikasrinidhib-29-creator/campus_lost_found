const express = require('express');
const fs = require('fs');
const path = require('path');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const upload = require('../middleware/upload');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = v => (typeof v === 'string' ? v.trim() : '');

function removeImage(file) {
  if (file) fs.unlink(path.join(__dirname, '..', 'uploads', path.basename(file)), () => {});
}

function pick(body) {
  return {
    type: str(body.type), name: str(body.name), category: str(body.category),
    description: str(body.description), location: str(body.location), date: str(body.date)
  };
}

// GET /api/items?q=&category=&location=&type=&status=&sort=newest|oldest&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    const { q, category, location, type, status } = req.query;
    if (str(q)) {
      const rx = new RegExp(escapeRegex(str(q)), 'i');
      filter.$or = [{ name: rx }, { description: rx }];
    }
    if (str(category)) filter.category = str(category);
    if (str(location)) filter.location = str(location);
    if (['lost', 'found'].includes(type)) filter.type = type;
    if (['open', 'resolved'].includes(status)) filter.status = status;

    const sort = req.query.sort === 'oldest' ? { date: 1 } : { date: -1, createdAt: -1 };
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

    const [items, total] = await Promise.all([
      Item.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('reporter', 'name'),
      Item.countDocuments(filter)
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// GET /api/items/mine
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const items = await Item.find({ reporter: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) { next(err); }
});

// CUSTOM FEATURE: duplicate-item alert.
// Finds opposite-type, same-category, still-open listings whose name or description shares words.
router.get('/duplicates', requireAuth, async (req, res, next) => {
  try {
    const type = str(req.query.type);
    const category = str(req.query.category);
    const name = str(req.query.name);
    if (!['lost', 'found'].includes(type) || !category || name.length < 2) return res.json({ matches: [] });

    const words = name.split(/\s+/).filter(w => w.length > 2).slice(0, 5).map(escapeRegex);
    if (!words.length) return res.json({ matches: [] });
    const rx = new RegExp(words.join('|'), 'i');

    const matches = await Item.find({
      type: type === 'lost' ? 'found' : 'lost',
      category, status: 'open', reporter: { $ne: req.user._id },
      $or: [{ name: rx }, { description: rx }]
    }).sort({ date: -1 }).limit(5).select('type name location date image');
    res.json({ matches });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate('reporter', 'name');
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json({ item });
  } catch (err) { next(err); }
});

router.post('/', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    const data = pick(req.body);
    if (data.date && new Date(data.date) > new Date()) {
      removeImage(req.file && req.file.filename);
      return res.status(400).json({ error: 'Date cannot be in the future' });
    }
    const item = await Item.create({
      ...data, reporter: req.user._id, image: req.file ? '/uploads/' + req.file.filename : ''
    });
    res.status(201).json({ item });
  } catch (err) {
    removeImage(req.file && req.file.filename);
    next(err);
  }
});

router.put('/:id', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) { removeImage(req.file && req.file.filename); return res.status(404).json({ error: 'Item not found' }); }
    if (!item.reporter.equals(req.user._id) && req.user.role !== 'admin') {
      removeImage(req.file && req.file.filename);
      return res.status(403).json({ error: 'You can only edit your own listings' });
    }
    const data = pick(req.body);
    for (const key of Object.keys(data)) if (data[key]) item[key] = data[key];
    if (['open', 'resolved'].includes(req.body.status)) item.status = req.body.status;
    if (req.file) { removeImage(item.image); item.image = '/uploads/' + req.file.filename; }
    await item.save();
    res.json({ item });
  } catch (err) {
    removeImage(req.file && req.file.filename);
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (!item.reporter.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own listings' });
    }
    await Claim.deleteMany({ item: item._id });
    removeImage(item.image);
    await item.deleteOne();
    res.json({ message: 'Listing deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
