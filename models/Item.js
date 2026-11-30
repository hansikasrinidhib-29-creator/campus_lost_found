const mongoose = require('mongoose');

const CATEGORIES = ['Electronics', 'Books & Stationery', 'ID & Cards', 'Clothing', 'Bags', 'Keys', 'Accessories', 'Other'];
const LOCATIONS = ['Main Library', 'Academic Block A', 'Academic Block B', 'Cafeteria', 'Hostel', 'Sports Complex', 'Auditorium', 'Parking Area', 'Other'];

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['lost', 'found'], required: [true, 'Listing type is required'] },
    name: { type: String, required: [true, 'Item name is required'], trim: true, minlength: 2, maxlength: 80 },
    category: { type: String, enum: { values: CATEGORIES, message: 'Invalid category' }, required: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 10, maxlength: 1000 },
    location: { type: String, enum: { values: LOCATIONS, message: 'Invalid location' }, required: true },
    date: { type: Date, required: [true, 'Date is required'] },
    image: { type: String, default: '' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Item', itemSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.LOCATIONS = LOCATIONS;
