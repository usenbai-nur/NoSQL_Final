const mongoose = require('mongoose');
const { Schema } = mongoose;

const orderItemSchema = new Schema({
  book: { type: Schema.Types.ObjectId, ref: 'Book' },
  title: String,
  qty: Number,
  price: Number
});

const orderSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  items: [orderItemSchema],
  total: Number,
  address: String,
  status: { type: String, enum: ['pending','processing','shipped','delivered','cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

// index to speed up lookup of user's orders and recent orders
orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
