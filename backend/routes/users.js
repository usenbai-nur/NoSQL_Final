const router = require('express').Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');

router.get('/me', auth, async (req,res)=>{
  res.json(req.user);
});

router.put('/me', auth, async (req,res,next)=>{
  const { name, address } = req.body;
  try{
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { name, address } }, { new: true }).select('-password');
    res.json(user);
  } catch(e){ next(e) }
});

router.delete('/me', auth, async (req,res,next)=>{
  try{
    await User.findByIdAndDelete(req.user._id);
    res.json({message:'deleted'});
  } catch(e){ next(e) }
});

module.exports = router;
