const router = require('express').Router();
const mongoose = require('mongoose');   // ← ОБЯЗАТЕЛЬНО
const { auth, adminOnly } = require('../middleware/auth');
const Order = require('../models/Order');
const Book = require('../models/Book');

// create order (decrement stock using a transaction when available)
router.post('/', auth, async (req,res,next)=>{
  try{
    const { items, address } = req.body; // items: [{book: id, qty}]
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'No items' });
    if (!address) return res.status(400).json({ message: 'Address required' });

    let savedOrder = null;
    const updatedList = [];
    try {
      const itemsDetailed = [];
      let total = 0;
      for (const it of items){
        const updated = await Book.findOneAndUpdate(
          { _id: it.book, stock: { $gte: it.qty } },
          { $inc: { stock: -it.qty } },
          { new: true }
        );
        if (!updated) throw new Error('Not enough stock or book not found for id: ' + it.book);
        updatedList.push({ id: updated._id, qty: it.qty });
        itemsDetailed.push({ book: updated._id, title: updated.title, qty: it.qty, price: updated.price });
        total += updated.price * it.qty;
      }
      const order = new Order({ user: req.user._id, items: itemsDetailed, total, address });
      savedOrder = await order.save();
      return res.json(savedOrder);
    } catch (err) {
      // rollback updates for items that were already decremented
      for (const u of updatedList){
        try { await Book.findByIdAndUpdate(u.id, { $inc: { stock: u.qty } }); } catch(_){}
      }
      throw err;
    }
  }catch(e){ next(e) }
});

// get my orders
router.get('/', auth, async (req,res)=>{
  const orders = await Order.find({ user: req.user._id }).populate('items.book');
  res.json(orders);
});

// admin: list all orders
router.get('/all', auth, adminOnly, async (req,res)=>{
  const orders = await Order.find().populate('user','name email').populate('items.book');
  res.json(orders);
});

// admin: update order status (advanced update)
router.put('/:id/status', auth, adminOnly, async (req,res)=>{
  const { status } = req.body;
  const order = await Order.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true });
  res.json(order);
});

// delete order (admin or user owner)
router.delete('/:id', auth, async (req,res)=>{
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({message:'Not found'});
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({message:'Forbidden'});
  await order.remove();
  res.json({message:'deleted'});
});

module.exports = router;
