const router = require('express').Router();
const Order = require('../models/Order');
const Book = require('../models/Book');
const { auth, adminOnly } = require('../middleware/auth');

// top-selling books
router.get('/top-selling', auth, adminOnly, async (req,res,next)=>{
  try{
    const pipeline = [
      { $unwind: '$items' },
      { $group: { _id: '$items.book', totalSold: { $sum: '$items.qty' } } },
      { $lookup: { from: 'books', localField: '_id', foreignField: '_id', as: 'book' } },
      { $unwind: '$book' },
      { $project: { totalSold:1, 'book.title':1, 'book.author':1 } },
      { $sort: { totalSold: -1 } },
      { $limit: 10 }
    ];
    const resAgg = await Order.aggregate(pipeline);
    res.json(resAgg);
  }catch(e){ next(e) }
});

// average ratings per book
router.get('/avg-ratings', async (req,res,next)=>{
  try{
    const pipeline = [
      { $unwind: '$reviews' },
      { $group: { _id: '$_id', avgRating: { $avg: '$reviews.rating' }, bookId: { $first: '$_id' }, title: { $first: '$title' } } },
      { $sort: { avgRating: -1 } }
    ];
    const BookModel = require('../models/Book');
    const out = await BookModel.aggregate(pipeline);
    res.json(out);
  }catch(e){ next(e) }
});

module.exports = router;
