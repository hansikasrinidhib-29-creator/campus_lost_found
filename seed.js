// Run with: npm run seed   (creates 1 admin, 2 students and 12 sample items, plus sample claims)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Item = require('./models/Item');
const Claim = require('./models/Claim');

const daysAgo = n => new Date(Date.now() - n * 86400000);

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Claim.deleteMany({})]);

  const hash = await bcrypt.hash('password123', 10);
  const [admin, asha, ravi] = await User.create([
    { name: 'Portal Admin', email: 'admin@sai.edu', password: hash, role: 'admin' },
    { name: 'Asha Menon', email: 'asha@sai.edu', password: hash },
    { name: 'Ravi Kumar', email: 'ravi@sai.edu', password: hash }
  ]);

  const items = await Item.create([
    { type: 'lost', name: 'Black HP Laptop Bag', category: 'Bags', description: 'Black backpack with a HP laptop inside and a red keychain on the zip.', location: 'Main Library', date: daysAgo(2), reporter: asha._id },
    { type: 'found', name: 'Blue Water Bottle', category: 'Accessories', description: 'Steel blue bottle with a sticker of a mountain, found near the benches.', location: 'Cafeteria', date: daysAgo(1), reporter: ravi._id },
    { type: 'lost', name: 'Student ID Card', category: 'ID & Cards', description: 'Sai University ID card in a transparent holder, name starts with A.', location: 'Academic Block A', date: daysAgo(3), reporter: asha._id },
    { type: 'found', name: 'Set of Keys', category: 'Keys', description: 'Three keys on a ring with a small football keychain.', location: 'Sports Complex', date: daysAgo(4), reporter: ravi._id },
    { type: 'lost', name: 'Casio Scientific Calculator', category: 'Electronics', description: 'Casio fx-991EX with initials RK written on the back cover.', location: 'Academic Block B', date: daysAgo(5), reporter: ravi._id },
    { type: 'found', name: 'Grey Hoodie', category: 'Clothing', description: 'Grey zip-up hoodie, size M, left on a chair after the evening lecture.', location: 'Auditorium', date: daysAgo(6), reporter: asha._id },
    { type: 'lost', name: 'Data Structures Textbook', category: 'Books & Stationery', description: 'Hardcover book with a yellow bookmark and notes inside the first chapter.', location: 'Main Library', date: daysAgo(7), reporter: ravi._id },
    { type: 'found', name: 'Wireless Earbuds Case', category: 'Electronics', description: 'White earbuds charging case, one earbud inside, no brand marking.', location: 'Hostel', date: daysAgo(2), reporter: asha._id },
    { type: 'lost', name: 'Silver Wrist Watch', category: 'Accessories', description: 'Silver analog watch with a brown leather strap, glass has a small scratch.', location: 'Sports Complex', date: daysAgo(9), reporter: asha._id },
    { type: 'found', name: 'Black Umbrella', category: 'Other', description: 'Large black umbrella with a wooden handle, left at the parking entrance.', location: 'Parking Area', date: daysAgo(8), reporter: ravi._id },
    { type: 'lost', name: 'Prescription Glasses', category: 'Accessories', description: 'Black rectangular frame glasses in a green hard case.', location: 'Cafeteria', date: daysAgo(10), reporter: ravi._id },
    { type: 'found', name: 'Physics Lab Record', category: 'Books & Stationery', description: 'Blue lab record notebook, name page is torn, experiment 5 half written.', location: 'Academic Block B', date: daysAgo(12), reporter: asha._id, status: 'resolved' }
  ]);

  await Claim.create([
    { item: items[1]._id, claimant: asha._id, message: 'This is my bottle, it has a dent near the base and the mountain sticker.', status: 'pending' },
    { item: items[0]._id, claimant: ravi._id, message: 'I found a similar bag, but I think this one belongs to someone else.', status: 'rejected' }
  ]);

  console.log('Seeded. Logins (password: password123): admin@sai.edu, asha@sai.edu, ravi@sai.edu');
  await mongoose.disconnect();
})();
