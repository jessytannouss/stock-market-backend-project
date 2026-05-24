import * as mongoose from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
dotenv.config();
const CmsUserSchema = new mongoose.Schema({
  fullName: String,
  email: String,
  password: String,
  role: String,
  isActive: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: false },
});
async function seed() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/stock_market';
  await mongoose.connect(uri);
  const CmsUser = mongoose.model('CmsUser', CmsUserSchema);
  const existing = await CmsUser.findOne({ email: 'admin@stockmarket.com' });
  if (existing) {
    console.log('Admin already exists — skipping seed.');
    await mongoose.disconnect();
    return;
  }
  const password = await bcrypt.hash('Admin@1234', 12);
  await CmsUser.create({
    fullName: 'Omar (Super Admin)',
    email: 'admin@stockmarket.com',
    password,
    role: 'administrator',
    mustChangePassword: true,
  });
  console.log('✅  Seeded CMS admin: admin@stockmarket.com / Admin@1234');
  await mongoose.disconnect();
}
seed().catch(console.error);
