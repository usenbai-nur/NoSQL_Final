// Main client JS for BookStore
const API = 'http://localhost:5000/api';

// ---- Auth helpers ----
function setToken(token){ localStorage.setItem('token', token) }
function getToken(){ return localStorage.getItem('token') }
function clearAuth(){ localStorage.removeItem('token'); localStorage.removeItem('user') }
async function fetchJSON(url, opts = {}){
  opts.headers = opts.headers || {};
  if (opts.body && typeof opts.body === 'object') {
    opts.body = JSON.stringify(opts.body);
    opts.headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(url, opts);
  const data = await res.json().catch(()=>null);
  if (!res.ok) throw data || { message: 'Network error' };
  return data;
}

// ---- Catalog & Index ----
async function loadCatalog(containerId='booksContainer', opts={}){
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '<p>Loading...</p>';
  try {
    const q = document.getElementById('q')?.value || '';
    const page = opts.page || 1;
    const limit = opts.limit || 12;
    const params = new URLSearchParams({ page, limit });
    if (q) params.set('q', q);
    const res = await fetchJSON(API + '/books?' + params.toString());
    // support old shape (array) for backward compatibility
    const books = Array.isArray(res) ? res : (res.items || []);
    el.innerHTML = '';
    if (!books.length){ el.innerHTML = '<p class="kv">No results</p>'; return; }
    books.forEach(b => el.appendChild(renderCard(b)));
    // pagination
    if (!Array.isArray(res)){
      const pager = document.createElement('div');
      pager.style.marginTop = '16px';
      const cur = res.page || 1;
      const pages = res.pages || 1;
      pager.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><button class="button ghost" ${cur<=1? 'disabled':''} onclick="loadCatalog('booksContainer',{page:${cur-1}})">Previous</button><div class="kv">Page ${cur} / ${pages} • ${res.total} results</div><button class="button ghost" ${cur>=pages? 'disabled':''} onclick="loadCatalog('booksContainer',{page:${cur+1}})">Next</button></div>`;
      el.appendChild(pager);
    }
  } catch (e) {
    el.innerHTML = '<p class="kv">Failed to load catalog</p>';
    console.error(e);
  }
}

function renderCard(b){
  const div = document.createElement('div');
  div.className = 'card';
  const img = b.images && b.images[0] ? b.images[0] : 'https://picsum.photos/seed/' + b._id + '/600/400';
  div.innerHTML = `
    <div class="thumb"><img src="${img}" alt="${escapeHtml(b.title)}"></div>
    <h3>${escapeHtml(b.title)}</h3>
    <p class="kv">${escapeHtml(b.author || '')}</p>
    <p class="muted">${escapeHtml((b.description||'').slice(0,120))}...</p>
    <div class="price">
      <div><span class="badge">${b.price}$</span></div>
      <div>
        <a class="button small" href="book.html?id=${b._id}">View</a>
        <button class="button small ghost" onclick="addToCart('${b._id}','${escapeAttr(b.title)}',${b.price})">Add</button>
      </div>
    </div>
  `;
  return div;
}

// ---- util helpers ----
function escapeHtml(s){ return s? String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) : '' }
function escapeAttr(s){ return (s||'').replace(/"/g,'&quot;') }

// ---- Cart ----
function getCart(){ return JSON.parse(localStorage.getItem('cart')||'[]') }
function saveCart(cart){ localStorage.setItem('cart', JSON.stringify(cart)) }
function addToCart(bookId, title, price){
  const cart = getCart();
  const item = cart.find(i=>i.book===bookId);
  if (item) item.qty++;
  else cart.push({ book: bookId, title, price, qty: 1 });
  saveCart(cart);
  toast('Added to cart');
}
function renderCart(areaId='cartArea'){
  const area = document.getElementById(areaId);
  if (!area) return;
  const cart = getCart();
  if (!cart.length){ area.innerHTML = '<p class="kv">Your cart is empty</p>'; return; }
  area.innerHTML = '';
  let total = 0;
  cart.forEach((i, idx)=>{
    const row = document.createElement('div');
    row.className = 'cartRow';
    row.innerHTML = `
      <div style="flex:1">
        <div><b>${escapeHtml(i.title)}</b></div>
        <div class="kv">${i.qty} × ${i.price}$</div>
      </div>
      <div>
        <div class="qty">
          <button onclick="changeQty(${idx}, -1)">−</button>
          <div style="min-width:28px;text-align:center">${i.qty}</div>
          <button onclick="changeQty(${idx}, 1)">+</button>
        </div>
        <div><button class="button small ghost" onclick="removeItem(${idx})">Remove</button></div>
      </div>
    `;
    area.appendChild(row);
    total += i.qty * i.price;
  });
  const footer = document.createElement('div');
  footer.style.marginTop = '12px';
  footer.innerHTML = `<div class="total">Total: ${total}$</div><div style="margin-top:10px"><button class="button" onclick="checkout()">${getToken()? 'Place order' : 'Login to checkout'}</button></div>`;
  area.appendChild(footer);
}
function changeQty(idx, delta){
  const cart = getCart();
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx,1);
  saveCart(cart);
  renderCart();
}
function removeItem(idx){ const cart = getCart(); cart.splice(idx,1); saveCart(cart); renderCart() }
async function checkout(){
  const token = getToken();
  if (!token){ location.href='login.html'; return; }
  const cart = getCart();
  if (!cart.length) return toast('Empty cart');
  const items = cart.map(i=>({ book: i.book, qty: i.qty }));
  const address = prompt('Shipping address (for demo):', localStorage.getItem('address')||'');
  if (!address) return;
  localStorage.setItem('address', address);
  try {
    const res = await fetchJSON(API + '/orders', { method: 'POST', body: { items, address } });
    localStorage.removeItem('cart');
    toast('Order placed: ' + res._id);
    renderCart();
  } catch (e) {
    toast(e.message || 'Order failed', true);
  }
}

// ---- Book detail page ----
async function loadBookDetail(){
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) return;
  try {
    const b = await fetchJSON(API + '/books/' + id);
    const el = document.getElementById('book');
    const img = b.images && b.images[0] ? b.images[0] : 'https://picsum.photos/seed/' + b._id + '/800/600';
    el.innerHTML = `
      <div class="detail">
        <div>
          <div class="card">
            <div class="thumb"><img src="${img}" alt="${escapeHtml(b.title)}"></div>
            <h2>${escapeHtml(b.title)}</h2>
            <div class="kv">By ${escapeHtml(b.author||'')}</div>
            <p class="muted">${escapeHtml(b.description||'No description')}</p>
            <div style="display:flex;gap:10px;margin-top:12px">
              <button class="button" onclick="addToCart('${b._id}','${escapeAttr(b.title)}',${b.price})">Add to cart</button>
              <button class="button ghost" onclick="buyNow('${b._id}',${b.price})">Buy now</button>
            </div>
            <div style="margin-top:12px" class="kv">Price: <b>${b.price}$</b> • Stock: ${b.stock}</div>
          </div>
        </div>
        <div>
          <div class="card">
            <h3>Reviews</h3>
            <div id="reviews">${(b.reviews||[]).map(r=>`<div class="review"><b>${escapeHtml(r.name||'User')}</b><div class="kv">Rating: ${r.rating}/5</div><div>${escapeHtml(r.comment||'')}</div></div>`).join('')}</div>
            <h4>Add review</h4>
            <div>
              <input id="revRating" class="input" placeholder="Rating 1-5">
              <textarea id="revComment" class="input" placeholder="Your review"></textarea>
              <button class="button" onclick="submitReview('${b._id}')">Submit review</button>
            </div>
          </div>
        </div>
      </div>
    `;
  } catch (e) {
    document.getElementById('book').innerHTML = '<p class="kv">Failed to load book</p>';
  }
}
async function submitReview(bookId){
  const rating = Number(document.getElementById('revRating').value);
  const comment = document.getElementById('revComment').value;
  if (!getToken()){ location.href='login.html'; return; }
  try {
    await fetchJSON(API + '/books/' + bookId + '/reviews', { method: 'POST', body: { rating, comment } });
    toast('Review submitted');
    loadBookDetail();
  } catch (e) { toast(e.message||'Failed', true); }
}
async function buyNow(bookId, price){
  if (!getToken()){ location.href='login.html'; return; }
  const qty = Number(prompt('Quantity', '1')) || 1;
  try {
    const res = await fetchJSON(API + '/orders', { method: 'POST', body: { items: [{ book: bookId, qty }], address: localStorage.getItem('address') || 'Demo address' } });
    toast('Order placed: ' + res._id);
  } catch (e) { toast(e.message||'Error', true); }
}

// ---- Auth pages ----
async function handleLogin(){
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  try {
    const res = await fetchJSON(API + '/auth/login', { method: 'POST', body: { email, password } });
    setToken(res.token);
    localStorage.setItem('user', JSON.stringify(res.user));
    toast('Logged in');
    location.href = 'index.html';
  } catch (e) { toast(e.message||'Login failed', true); }
}
async function handleRegister(){
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  try {
    const res = await fetchJSON(API + '/auth/register', { method: 'POST', body: { name, email, password } });
    setToken(res.token);
    localStorage.setItem('user', JSON.stringify(res.user));
    toast('Registered');
    location.href = 'index.html';
  } catch (e) { toast(e.message||'Register failed', true); }
}

// ---- Admin ----
async function adminCreateBook(){
  const title = document.getElementById('title').value;
  const author = document.getElementById('author').value;
  const price = Number(document.getElementById('price').value) || 0;
  const stock = Number(document.getElementById('stock').value) || 0;
  try {
    await fetchJSON(API + '/books', { method: 'POST', body: { title, author, price, stock } });
    toast('Book created');
    document.getElementById('title').value=''; document.getElementById('author').value=''; document.getElementById('price').value=''; document.getElementById('stock').value='';
    loadAdminBooks();
  } catch (e) { toast(e.message||'Create failed', true); }
}

async function loadAdminBooks(){
  try {
    const res = await fetchJSON(API + '/books?limit=100');
    const books = Array.isArray(res) ? res : (res.items || []);
    const el = document.getElementById('booksAdmin');
    if (!el) return;
    el.innerHTML = books.map(b=>`<div class="card small" style="margin-bottom:8px"><b>${escapeHtml(b.title)}</b><div class="kv">By ${escapeHtml(b.author||'')} • ${b.price}$ • Stock: ${b.stock}</div><div style="margin-top:8px;display:flex;gap:8px"><button class="button small" onclick="adminEditBook('${b._id}')">Edit</button><button class="button small ghost" onclick="adminDeleteBook('${b._id}')">Delete</button></div></div>`).join('');
  } catch (e) { const el = document.getElementById('booksAdmin'); if (el) el.innerHTML = '<p class="kv">Login as admin</p>'; }
}

async function adminDeleteBook(id){
  if (!confirm('Delete this book?')) return;
  try{
    await fetchJSON(API + '/books/' + id, { method: 'DELETE' });
    toast('Deleted');
    loadAdminBooks();
  } catch(e){ toast(e.message||'Delete failed', true); }
}

async function adminEditBook(id){
  try{
    const b = await fetchJSON(API + '/books/' + id);
    const title = prompt('Title', b.title); if (title===null) return;
    const author = prompt('Author', b.author || ''); if (author===null) return;
    const price = Number(prompt('Price', b.price)) || 0;
    const stock = Number(prompt('Stock', b.stock)) || 0;
    await fetchJSON(API + '/books/' + id, { method: 'PUT', body: { title, author, price, stock } });
    toast('Updated');
    loadAdminBooks();
  }catch(e){ toast(e.message||'Update failed', true) }
}
async function loadAdminOrders(){
  try {
    const data = await fetchJSON(API + '/admin/orders/all');
    const el = document.getElementById('ordersList') || document.getElementById('orders');
    if (!el) return;
    el.innerHTML = data.map(o=>`<div class="card small" style="margin-bottom:8px"><b>Order ${o._id}</b><div class="kv">User: ${escapeHtml(o.user?.name||'')} • Total: ${o.total}$ • Status: ${o.status}</div></div>`).join('');
  } catch (e) { const el = document.getElementById('ordersList') || document.getElementById('orders'); if (el) el.innerHTML = '<p class="kv">Login as admin</p>'; }
}

// ---- small UI helpers ----
function toast(msg, isError=false){
  const t = document.createElement('div');
  t.innerText = msg;
  t.style.position='fixed';t.style.right='18px';t.style.bottom='18px';
  t.style.background = isError ? 'rgba(239,68,68,0.95)' : 'rgba(11,116,255,0.95)';
  t.style.color='white';t.style.padding='10px 14px';t.style.borderRadius='10px';
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 3000);
}

// ---- init small UI bits ----
document.addEventListener('DOMContentLoaded', ()=>{
  // expose to window
  window.addToCart = addToCart;
  window.loadCatalog = loadCatalog;
  window.renderCart = renderCart;
  window.changeQty = changeQty;
  window.removeItem = removeItem;
  window.checkout = checkout;
  window.loadBookDetail = loadBookDetail;
  window.submitReview = submitReview;
  window.handleLogin = handleLogin;
  window.handleRegister = handleRegister;
  window.adminCreateBook = adminCreateBook;
  window.loadAdminOrders = loadAdminOrders;
  window.loadAdminBooks = loadAdminBooks;
  window.adminDeleteBook = adminDeleteBook;
  window.adminEditBook = adminEditBook;
  window.buyNow = buyNow;
  // auto-run on index
  if (document.getElementById('booksContainer')) loadCatalog('booksContainer');
  if (document.getElementById('cartArea')) renderCart('cartArea');
  if (document.getElementById('book')) loadBookDetail();
  if (document.getElementById('orders') || document.getElementById('ordersList')) loadAdminOrders();
  if (document.getElementById('booksAdmin')) loadAdminBooks();
});
