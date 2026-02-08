const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function auth(req, res, next){
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({message:'No token'});
  try{
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id).select('-password');
    if (!user) return res.status(401).json({message:'User not found'});
    req.user = user;
    next();
  } catch(err){
    return res.status(401).json({message:'Invalid token'});
  }
}

function adminOnly(req,res,next){
  if (!req.user) return res.status(401).json({message:'No user'});
  if (req.user.role !== 'admin') return res.status(403).json({message:'Admin only'});
  next();
}

module.exports = { auth, adminOnly };
