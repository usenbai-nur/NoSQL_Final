require('dotenv').config();
const mongoose = require('mongoose');
const Book = require('../models/Book');
const User = require('../models/User');

async function run(){
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');
  await Book.deleteMany({});
  await User.deleteMany({});

  const admin = new User({ name:'Admin', email:'admin@example.com', password:'admin123', role:'admin' });
  const user = new User({ name:'User', email:'user@example.com', password:'user123', role:'user' });
  await admin.save(); await user.save();

  const books = [
    { title:'Clean Code', author:'Robert C. Martin', description:'A Handbook of Agile Software Craftsmanship', price:25, categories:['Programming','Software'], stock:10, images:[] },
    { title:'Eloquent JavaScript', author:'Marijn Haverbeke', description:'Modern introduction to JS', price:20, categories:['Programming','JavaScript'], stock:8 },
    { title:'You Don’t Know JS', author:'Kyle Simpson', description:'Deep dive into JS', price:30, categories:['Programming','JavaScript'], stock:5 },
    { title:'The Pragmatic Programmer', author:'Andrew Hunt', description:'Classic programming book', price:28, categories:['Programming'], stock:12 }
  ];
  await Book.insertMany(books);
  console.log('Seed done');
  process.exit(0);
}
run().catch(e=>{ console.error(e); process.exit(1); });
