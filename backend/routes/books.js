const router = require('express').Router();
const Book = require('../models/Book');
const { auth, adminOnly } = require('../middleware/auth');
const mongoose = require('mongoose');

// create book (admin)
router.post('/', auth, adminOnly, async (req,res,next)=>{
  try{
    const book = new Book(req.body);
    await book.save();
    res.json(book);
  } catch(e){ next(e) }
});

// list books with pagination & filters
router.get('/', async (req,res, next)=>{
  try{
    const { page=1, limit=12, q, category, minPrice, maxPrice } = req.query;
    const filter = {};
    if (q) filter.$text = { $search: q };
    if (category) filter.categories = category;
    if (minPrice || maxPrice) filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
    const skip = (Number(page)-1)*Number(limit);
    const total = await Book.countDocuments(filter);
    let booksQuery = Book.find(filter).skip(skip).limit(Number(limit));
    if (q) booksQuery = booksQuery.sort({ score: { $meta: 'textScore' } }).select({ score: { $meta: 'textScore' } });
    else booksQuery = booksQuery.sort({ createdAt: -1 });
    const books = await booksQuery;
    const pages = Math.max(1, Math.ceil(total / Number(limit)));
    res.json({ items: books, total, page: Number(page), pages });
  }catch(e){ next(e) }
});

// get detail
router.get('/:id', async (req,res,next)=>{
  try{
    const book = await Book.findById(req.params.id).populate('reviews.user','name');
    if (!book) return res.status(404).json({message:'Not found'});
    res.json(book);
  }catch(e){ next(e) }
});

// update book (admin)
router.put('/:id', auth, adminOnly, async (req,res,next)=>{
  try{
    const book = await Book.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    res.json(book);
  }catch(e){ next(e) }
});

// delete (admin)
router.delete('/:id', auth, adminOnly, async (req,res,next)=>{
  try{
    await Book.findByIdAndDelete(req.params.id);
    res.json({message:'deleted'});
  }catch(e){ next(e) }
});

// add review ($push embedded)
router.post('/:id/reviews', auth, async (req,res,next)=>{
  try{
    const bookId = req.params.id;
    const { rating, comment } = req.body;
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({message:'No book'});
    const review = { user: req.user._id, name: req.user.name, rating, comment };
    await Book.findByIdAndUpdate(bookId, { $push: { reviews: review } }, { new: true });
    res.json({message:'review added'});
  }catch(e){ next(e) }
});

// update review (positional operator)
router.put('/:id/reviews/:reviewId', auth, async (req,res,next)=>{
  try{
    const { rating, comment } = req.body;
    const bookId = req.params.id;
    const reviewId = req.params.reviewId;
    // only author's review or admin
    const book = await Book.findOne({ _id: bookId, 'reviews._id': reviewId });
    if (!book) return res.status(404).json({message:'Not found'});
    const review = book.reviews.id(reviewId);
    if (!review) return res.status(404).json({message:'Review not found'});
    if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({message:'Forbidden'});
    // use positional update
    await Book.updateOne(
      { _id: bookId, 'reviews._id': reviewId },
      { $set: { 'reviews.$.rating': rating, 'reviews.$.comment': comment } }
    );
    res.json({message:'updated'});
  }catch(e){ next(e) }
});

// delete review ($pull)
router.delete('/:id/reviews/:reviewId', auth, async (req,res,next)=>{
  try{
    const book = await Book.findOne({ _id: req.params.id, 'reviews._id': req.params.reviewId });
    if (!book) return res.status(404).json({message:'Not found'});
    const review = book.reviews.id(req.params.reviewId);
    if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({message:'Forbidden'});
    await Book.updateOne({ _id: req.params.id }, { $pull: { reviews: { _id: req.params.reviewId } } });
    res.json({message:'deleted'});
  }catch(e){ next(e) }
});

module.exports = router;
