const mongoose = require('mongoose');
const { Schema } = mongoose;

const reviewSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  rating: { type: Number, min:1, max:5, required: true },
  comment: String,
  createdAt: { type: Date, default: Date.now }
});

const bookSchema = new Schema({
  title: { type: String, required: true },
  author: String,
  description: String,
  price: { type: Number, required: true },
  categories: [String],
  stock: { type: Number, default: 0 },
  images: [String],
  reviews: [reviewSchema], // embedded
  createdAt: { type: Date, default: Date.now }
});

// compound index for fast search by title+author
bookSchema.index({ title: 1, author: 1 });
bookSchema.index({ price: 1, categories: 1 });
// text index for full-text search on title, author and description
bookSchema.index({ title: 'text', author: 'text', description: 'text' });

module.exports = mongoose.model('Book', bookSchema);
