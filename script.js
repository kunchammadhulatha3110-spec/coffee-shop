/* ============ DATA ============ */
const MENU = [
  {id:'esp1', cat:'Espresso', name:'Single Origin Espresso', desc:'Pulled short and bright — citrus and stone fruit.', price:180, roast:1, available:true, ratings:[5,4]},
  {id:'esp2', cat:'Espresso', name:'Cortado', desc:'Equal parts espresso and steamed milk, no foam.', price:230, roast:2, available:true, ratings:[4]},
  {id:'esp3', cat:'Espresso', name:'Oak Barrel Latte', desc:'Our dark roast latte, finished with barrel-aged vanilla.', price:280, roast:3, popular:true, available:true, ratings:[5,5,4]},
  {id:'esp4', cat:'Espresso', name:'Cappuccino', desc:'Classic ratio, microfoam poured to a rosetta.', price:240, roast:2, available:true, ratings:[]},
  {id:'flt1', cat:'Filter', name:'Pour Over — Rotating Origin', desc:"Today: Yirgacheffe, washed. Ask us what's on.", price:250, roast:1, available:true, ratings:[5]},
  {id:'flt2', cat:'Filter', name:'Batch Brew', desc:'Our house blend, brewed fresh every 30 minutes.', price:160, roast:2, available:true, ratings:[]},
  {id:'flt3', cat:'Filter', name:'Cold Brew', desc:'Steeped 18 hours, served over ice.', price:220, roast:3, popular:true, available:true, ratings:[5,4]},
  {id:'pas1', cat:'Pastries', name:'Brown Butter Croissant', desc:'Laminated in-house, baked twice daily.', price:150, roast:0, available:true, ratings:[4]},
  {id:'pas2', cat:'Pastries', name:'Cardamom Bun', desc:'Slow-proofed, finished with pearl sugar.', price:130, roast:0, available:true, ratings:[]},
  {id:'pas3', cat:'Pastries', name:'Olive Oil Cake', desc:'Citrus-glazed, made with our house blend grounds.', price:140, roast:0, available:true, ratings:[]},
];
const CATS = ['All','Espresso','Filter','Pastries'];
const PROMO_CODES = { 'EMBER10': 10, 'WELCOME15': 15 };
const SIZE_OPTIONS = [ {key:'regular', label:'Regular', delta:0}, {key:'large', label:'Large', delta:40} ];
const MILK_OPTIONS = [ {key:'whole', label:'Whole milk', delta:0}, {key:'oat', label:'Oat milk', delta:20}, {key:'almond', label:'Almond milk', delta:20} ];
const STAGES = [
  {key:'received', label:'Order received', sub:'We have it queued for the bar.'},
  {key:'preparing', label:'Preparing', sub:'Your order is being made right now.'},
  {key:'ready', label:'Ready', sub:'Come grab it, or it is on its way.'},
  {key:'completed', label:'Completed', sub:'Enjoy!'},
];

/* ============ STATE (in-memory only, resets on page reload) ============ */
let cart = [];
let orders = [];
let orderCounter = 1042;
let activeTab = 'All';
let searchTerm = '';
let fulfillment = 'pickup';
let currentOrderId = null;
let statusTimers = {};
let appliedPromo = null;
let adminFilter = 'all';
let loyalty = {};
let favorites = [];
let customizeId = null;
let myRatedItems = [];   // items this browser session already rated, to avoid double-count in demo

/* ============ MENU RENDER ============ */
function roastDots(level){
  let s = '<span class="roast-dial">';
  for(let i=1;i<=3;i++){ s += `<span class="seg ${i<=level?'on':''}"></span>`; }
  s += '</span>';
  return s;
}
function renderTabs(){
  const el = document.getElementById('menuTabs');
  el.innerHTML = CATS.map(c => `<button class="menu-tab ${c===activeTab?'active':''}" onclick="setTab('${c}')">${c}</button>`).join('')
    + `<button class="menu-tab fav-tab ${activeTab==='Favorites'?'active':''}" onclick="setTab('Favorites')">♥ Favorites</button>`;
}
function setTab(c){ activeTab = c; renderTabs(); renderMenu(); }
function onSearch(){
  searchTerm = document.getElementById('menuSearch').value.trim().toLowerCase();
  renderMenu();
}
function toggleFavorite(id, evt){
  if(evt) evt.stopPropagation();
  if(favorites.includes(id)){ favorites = favorites.filter(f=>f!==id); }
  else { favorites.push(id); showToast('Added to favorites'); }
  renderMenu();
}
function avgRating(m){
  if(!m.ratings || m.ratings.length===0) return null;
  return (m.ratings.reduce((a,b)=>a+b,0) / m.ratings.length);
}
function starRow(id, avg, count){
  let stars = '';
  for(let i=1;i<=5;i++){
    const filled = avg!==null && i<=Math.round(avg);
    stars += `<span class="star ${filled?'on':''}" onclick="rateItem('${id}',${i},event)">★</span>`;
  }
  return `<div class="rating-row">${stars} ${avg!==null ? `<span class="rating-num">${avg.toFixed(1)} (${count})</span>` : `<span class="rating-num">Rate this</span>`}</div>`;
}
function rateItem(id, stars, evt){
  if(evt) evt.stopPropagation();
  const m = MENU.find(x=>x.id===id);
  if(!m) return;
  m.ratings.push(stars);
  showToast('Thanks for rating!');
  renderMenu();
}
function renderMenu(){
  const el = document.getElementById('menuGrid');
  const noResults = document.getElementById('noResults');
  let items = MENU.filter(m => activeTab==='All' || m.cat===activeTab || (activeTab==='Favorites' && favorites.includes(m.id)));
  if(searchTerm){
    items = items.filter(m => m.name.toLowerCase().includes(searchTerm) || m.desc.toLowerCase().includes(searchTerm));
  }
  if(items.length===0){
    el.innerHTML = '';
    noResults.style.display = 'block';
    noResults.textContent = activeTab==='Favorites' ? 'No favorites yet — tap the heart on any item.' : 'No items match your search. Try a different word.';
    return;
  }
  noResults.style.display = 'none';
  el.innerHTML = items.map(m => {
    const avg = avgRating(m);
    return `
    <div class="item ${!m.available?'sold-out':''}">
      ${m.popular ? '<span class="popular-badge">Popular</span>' : ''}
      <button class="fav-btn ${favorites.includes(m.id)?'on':''}" onclick="toggleFavorite('${m.id}', event)">♥</button>
      <div class="item-top">
        <h3>${m.name}</h3>
        <span class="price">₹${m.price}</span>
      </div>
      <p class="desc">${m.desc}</p>
      ${starRow(m.id, avg, m.ratings.length)}
      <div class="item-bottom">
        ${m.roast>0 ? roastDots(m.roast) : '<span class="roast-label">Bakery</span>'}
        ${m.available
          ? `<button class="add-btn" id="add-${m.id}" onclick="${m.roast>0 ? `openCustomize('${m.id}')` : `addToCart('${m.id}')`}">${m.roast>0 ? 'Customize' : 'Add'}</button>`
          : `<button class="add-btn" disabled style="opacity:.4;cursor:not-allowed;">Sold out</button>`}
      </div>
    </div>`;
  }).join('');
}

/* ============ CUSTOMIZE MODAL (size + milk) ============ */
function openCustomize(id){
  const m = MENU.find(x=>x.id===id);
  if(!m || !m.available) return;
  customizeId = id;
  document.getElementById('customizeName').textContent = m.name;
  document.getElementById('customizeDesc').textContent = m.desc;
  const sizeEl = document.getElementById('customizeSizes');
  sizeEl.innerHTML = SIZE_OPTIONS.map((s,i)=>`
    <label class="option-pill">
      <input type="radio" name="sizeOpt" value="${s.key}" ${i===0?'checked':''} onchange="updateCustomizePrice()">
      <span>${s.label}${s.delta>0?' (+₹'+s.delta+')':''}</span>
    </label>`).join('');
  const milkWrap = document.getElementById('customizeMilkWrap');
  if(m.cat==='Espresso'){
    milkWrap.style.display = 'block';
    document.getElementById('customizeMilk').innerHTML = MILK_OPTIONS.map((mo,i)=>`
      <label class="option-pill">
        <input type="radio" name="milkOpt" value="${mo.key}" ${i===0?'checked':''} onchange="updateCustomizePrice()">
        <span>${mo.label}${mo.delta>0?' (+₹'+mo.delta+')':''}</span>
      </label>`).join('');
  } else {
    milkWrap.style.display = 'none';
  }
  updateCustomizePrice();
  document.getElementById('modalOverlay').classList.add('show');
  document.getElementById('customizeModal').classList.add('show');
}
function closeCustomize(){
  document.getElementById('modalOverlay').classList.remove('show');
  document.getElementById('customizeModal').classList.remove('show');
  customizeId = null;
}
function currentUnitPrice(){
  const m = MENU.find(x=>x.id===customizeId);
  if(!m) return 0;
  const sizeKey = (document.querySelector('input[name="sizeOpt"]:checked')||{}).value || 'regular';
  const size = SIZE_OPTIONS.find(s=>s.key===sizeKey);
  let price = m.price + size.delta;
  if(m.cat==='Espresso'){
    const milkKey = (document.querySelector('input[name="milkOpt"]:checked')||{}).value || 'whole';
    const milk = MILK_OPTIONS.find(mo=>mo.key===milkKey);
    price += milk.delta;
  }
  return price;
}
function updateCustomizePrice(){
  document.getElementById('customizePrice').textContent = '₹'+currentUnitPrice();
}
function confirmCustomize(){
  const m = MENU.find(x=>x.id===customizeId);
  if(!m) return;
  const sizeKey = (document.querySelector('input[name="sizeOpt"]:checked')||{}).value || 'regular';
  const size = SIZE_OPTIONS.find(s=>s.key===sizeKey);
  let milk = null;
  if(m.cat==='Espresso'){
    const milkKey = (document.querySelector('input[name="milkOpt"]:checked')||{}).value || 'whole';
    milk = MILK_OPTIONS.find(mo=>mo.key===milkKey);
  }
  const unitPrice = currentUnitPrice();
  const variantLabel = [size.key!=='regular'?size.label:null, milk&&milk.key!=='whole'?milk.label:null].filter(Boolean).join(' · ');
  const lineKey = m.id + '|' + size.key + '|' + (milk?milk.key:'none');
  const existing = cart.find(l=>l.lineKey===lineKey);
  if(existing){ existing.qty++; }
  else { cart.push({ lineKey, id:m.id, qty:1, unitPrice, variantLabel }); }
  updateCartCount();
  renderCartDrawer();
  closeCustomize();
  showToast('Added to cart');
}

/* ============ CART ============ */
function addToCart(id){
  const m = MENU.find(x=>x.id===id);
  if(!m || !m.available) return;
  const lineKey = id + '|regular|none';
  const line = cart.find(l => l.lineKey===lineKey);
  if(line){ line.qty++; } else { cart.push({lineKey, id, qty:1, unitPrice:m.price, variantLabel:''}); }
  updateCartCount();
  renderCartDrawer();
  const btn = document.getElementById('add-'+id);
  if(btn){
    btn.textContent = 'Added';
    btn.classList.add('added');
    setTimeout(()=>{ btn.textContent='Add'; btn.classList.remove('added'); }, 900);
  }
  showToast('Added to cart');
}
function addRawLine(id, qty, unitPrice, variantLabel){
  const lineKey = id + '|reorder-' + Date.now() + '-' + Math.random().toString(36).slice(2,6);
  cart.push({lineKey, id, qty, unitPrice, variantLabel: variantLabel||''});
}
function changeQty(lineKey, delta){
  const line = cart.find(l => l.lineKey===lineKey);
  if(!line) return;
  line.qty += delta;
  if(line.qty<=0) cart = cart.filter(l => l.lineKey!==lineKey);
  updateCartCount();
  renderCartDrawer();
}
function cartTotal(){
  return cart.reduce((sum,l)=> sum + l.unitPrice*l.qty, 0);
}
function cartCountTotal(){ return cart.reduce((s,l)=>s+l.qty,0); }
function updateCartCount(){ document.getElementById('cartCount').textContent = cartCountTotal(); }

function pendingOrderCount(){
  return orders.filter(o=>o.status==='received' || o.status==='preparing').length;
}
function estimateWaitMinutes(){
  return Math.min(8 + pendingOrderCount()*3, 30);
}

function renderCartDrawer(){
  const body = document.getElementById('cartBody');
  const foot = document.getElementById('cartFoot');
  if(cart.length===0){
    body.innerHTML = '<div class="empty-cart">Your cart is empty.<br>Add something from the menu to get started.</div>';
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.map(l=>{
    const m = MENU.find(x=>x.id===l.id);
    return `
    <div class="cart-line">
      <div class="cart-line-info">
        <h4>${m ? m.name : 'Item'}</h4>
        <div class="sub">${l.variantLabel ? l.variantLabel+' · ' : ''}₹${l.unitPrice} each</div>
        <div class="qty-ctrl">
          <button onclick="changeQty('${l.lineKey}',-1)">−</button>
          <span>${l.qty}</span>
          <button onclick="changeQty('${l.lineKey}',1)">+</button>
        </div>
      </div>
      <div class="line-total">₹${l.unitPrice*l.qty}</div>
    </div>`;
  }).join('');
  const total = cartTotal();
  foot.innerHTML = `
    <div class="row"><span>Subtotal</span><span>₹${total}</span></div>
    <div class="row total"><span>Total</span><span>₹${total}</span></div>
    <button class="btn-primary" style="width:100%;margin-top:12px;" onclick="openCheckout()">Checkout</button>
  `;
}

/* ============ DRAWER NAV ============ */
function closeAllDrawers(){
  ['cartDrawer','checkoutDrawer','confirmDrawer','trackDrawer'].forEach(id=>document.getElementById(id).classList.remove('show'));
  document.getElementById('overlay').classList.remove('show');
  closeCustomize();
}
function openDrawer(id){
  closeAllDrawers();
  document.getElementById(id).classList.add('show');
  document.getElementById('overlay').classList.add('show');
}
function openCart(){ renderCartDrawer(); openDrawer('cartDrawer'); }
function openCheckout(){
  if(cart.length===0){ showToast('Your cart is empty'); return; }
  appliedPromo = null;
  document.getElementById('promoCode').value = '';
  document.getElementById('promoMsg').textContent = '';
  document.getElementById('promoMsg').className = 'promo-msg';
  document.getElementById('waitEstimate').textContent = `Estimated ready time: ~${estimateWaitMinutes()} min (based on the current queue)`;
  updateCheckoutTotals();
  openDrawer('checkoutDrawer');
}
function setFulfillment(type){
  fulfillment = type;
  document.getElementById('pickupBtn').classList.toggle('active', type==='pickup');
  document.getElementById('deliveryBtn').classList.toggle('active', type==='delivery');
  document.getElementById('dineinBtn').classList.toggle('active', type==='dinein');
  document.getElementById('addressField').style.display = type==='delivery' ? 'block':'none';
  document.getElementById('tableField').style.display = type==='dinein' ? 'block':'none';
}
function updateCheckoutTotals(){
  const subtotal = cartTotal();
  document.getElementById('checkoutItemCount').textContent = cartCountTotal();
  let discount = 0;
  if(appliedPromo){ discount = Math.round(subtotal * appliedPromo.percent / 100); }
  const discountRow = document.getElementById('discountRow');
  if(discount > 0){
    discountRow.style.display = 'flex';
    document.getElementById('discountAmt').textContent = '−₹'+discount;
  } else {
    discountRow.style.display = 'none';
  }
  document.getElementById('checkoutTotal').textContent = '₹'+(subtotal - discount);
}
function applyPromo(){
  const codeInput = document.getElementById('promoCode');
  const msg = document.getElementById('promoMsg');
  const code = codeInput.value.trim().toUpperCase();
  if(!code){ msg.textContent = 'Enter a code first'; msg.className = 'promo-msg err'; return; }
  if(PROMO_CODES[code]){
    appliedPromo = { code, percent: PROMO_CODES[code] };
    msg.textContent = `${code} applied — ${PROMO_CODES[code]}% off`;
    msg.className = 'promo-msg ok';
  } else {
    appliedPromo = null;
    msg.textContent = 'That code is not valid';
    msg.className = 'promo-msg err';
  }
  updateCheckoutTotals();
}

/* ============ PLACE ORDER ============ */
function placeOrder(){
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  const table = document.getElementById('custTable').value.trim();
  const notes = document.getElementById('custNotes').value.trim();

  if(!name || !phone){ showToast('Please add your name and phone'); return; }
  if(fulfillment==='delivery' && !address){ showToast('Please add a delivery address'); return; }
  if(fulfillment==='dinein' && !table){ showToast('Please add your table number'); return; }

  const subtotal = cartTotal();
  const discount = appliedPromo ? Math.round(subtotal * appliedPromo.percent / 100) : 0;
  const total = subtotal - discount;
  const pointsEarned = Math.floor(total/10);
  loyalty[phone] = (loyalty[phone]||0) + pointsEarned;

  const orderId = 'EO-' + (orderCounter++);
  const order = {
    orderId,
    items: cart.map(l=>{
      const m = MENU.find(x=>x.id===l.id);
      return { id:l.id, name:(m?m.name:'Item') + (l.variantLabel?' ('+l.variantLabel+')':''), qty:l.qty, price:l.unitPrice, variantLabel:l.variantLabel };
    }),
    subtotal, discount, promoCode: appliedPromo ? appliedPromo.code : null,
    total, pointsEarned,
    name, phone, address, table, notes,
    fulfillment,
    status: 'received',
    cancelled: false,
    placedAt: new Date(),
  };
  orders.unshift(order);
  currentOrderId = orderId;

  cart = [];
  updateCartCount();

  renderConfirm(orderId);
  openDrawer('confirmDrawer');
  renderAdmin();

  scheduleAutoProgress(orderId);

  document.getElementById('custName').value='';
  document.getElementById('custPhone').value='';
  document.getElementById('custAddress').value='';
  document.getElementById('custTable').value='';
  document.getElementById('custNotes').value='';
  document.getElementById('promoCode').value='';
  appliedPromo = null;
}

function scheduleAutoProgress(orderId){
  if(statusTimers[orderId]) statusTimers[orderId].forEach(t=>clearTimeout(t));
  statusTimers[orderId] = [
    setTimeout(()=>advanceOrder(orderId,'preparing'), 9000),
    setTimeout(()=>advanceOrder(orderId,'ready'), 20000),
  ];
}
function advanceOrder(orderId, status){
  const order = orders.find(o=>o.orderId===orderId);
  if(!order || order.cancelled) return;
  const order_i = STAGES.findIndex(s=>s.key===order.status);
  const new_i = STAGES.findIndex(s=>s.key===status);
  if(new_i <= order_i) return;
  order.status = status;
  if(currentOrderId===orderId) renderConfirm(orderId);
  renderAdmin();
}
function cancelOrder(orderId){
  const order = orders.find(o=>o.orderId===orderId);
  if(!order) return;
  if(order.status !== 'received'){ showToast('Too late to cancel — the bar has already started it'); return; }
  order.cancelled = true;
  if(statusTimers[orderId]) statusTimers[orderId].forEach(t=>clearTimeout(t));
  if(currentOrderId===orderId) renderConfirm(orderId);
  renderAdmin();
  showToast('Order cancelled');
}

/* ============ CONFIRMATION / STATUS ============ */
function renderConfirm(orderId){
  const order = orders.find(o=>o.orderId===orderId);
  const body = document.getElementById('confirmBody');
  if(!order){ body.innerHTML = '<div class="empty-cart">No active order yet.</div>'; return; }

  const itemsHtml = order.items.map(i=>`<div class="row"><span>${i.qty} × ${i.name}</span><span>₹${i.price*i.qty}</span></div>`).join('');
  const discountHtml = order.discount>0
    ? `<div class="row"><span>Discount (${order.promoCode})</span><span>−₹${order.discount}</span></div>`
    : '';

  if(order.cancelled){
    body.innerHTML = `
      <p style="color:var(--cream-dim);font-size:13px;margin:0;">Order</p>
      <div class="order-num">${order.orderId}</div>
      <p class="cancelled-note">This order was cancelled. No charge was made.</p>
      <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:14px;">
        ${itemsHtml}
        <div class="row total"><span>Total</span><span>₹${order.total}</span></div>
      </div>
    `;
    return;
  }

  const curIdx = STAGES.findIndex(s=>s.key===order.status);
  let stepsHtml = '';
  STAGES.forEach((s,i)=>{
    const done = i < curIdx;
    const active = i === curIdx;
    stepsHtml += `
      <div class="step ${done?'done':''} ${active?'active':''}">
        <div class="dot"></div>
        <div><h4>${s.label}</h4><p>${s.sub}</p></div>
      </div>`;
    if(i < STAGES.length-1){
      stepsHtml += `<div class="step-line ${i<curIdx?'done':''}" style="margin-left:10px;"></div>`;
    }
  });

  let fulfillLine = 'Pickup at Ember &amp; Oak, Banjara Hills · ready in ~10–15 min';
  if(order.fulfillment==='delivery') fulfillLine = 'Delivering to: '+order.address;
  if(order.fulfillment==='dinein') fulfillLine = 'Dine-in · '+order.table;

  const cancelBtn = order.status==='received'
    ? `<button class="cancel-link" onclick="cancelOrder('${order.orderId}')">Cancel this order</button>` : '';

  body.innerHTML = `
    <p style="color:var(--cream-dim);font-size:13px;margin:0;">Order confirmed</p>
    <div class="order-num">${order.orderId}</div>
    <p style="color:var(--cream-dim);font-size:13.5px;margin:0 0 20px;">${fulfillLine}</p>
    <div class="stepper">${stepsHtml}</div>
    <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:6px;">
      ${itemsHtml}
      ${discountHtml}
      <div class="row total"><span>Total</span><span>₹${order.total}</span></div>
    </div>
    <div class="loyalty-note">☕ You earned <strong>${order.pointsEarned} points</strong> on this order — ${loyalty[order.phone]||0} points total. Every 100 points = a free drink.</div>
    ${cancelBtn}
  `;
}

/* ============ TOAST ============ */
let toastTimer;
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), 1800);
}

/* ============ TRACK ORDER (lookup by phone) ============ */
function openTrackOrder(){
  document.getElementById('trackResults').innerHTML = '';
  document.getElementById('trackPhone').value = '';
  openDrawer('trackDrawer');
}
function lookupOrders(){
  const phone = document.getElementById('trackPhone').value.trim();
  const el = document.getElementById('trackResults');
  if(!phone){ showToast('Enter the phone number you ordered with'); return; }
  const matches = orders.filter(o => o.phone === phone);
  if(matches.length===0){
    el.innerHTML = '<div class="track-empty">No orders found for that number yet.</div>';
    return;
  }
  const points = loyalty[phone] || 0;
  el.innerHTML = `<div class="track-empty" style="padding:10px 0;border-bottom:1px solid var(--line);margin-bottom:6px;">Loyalty balance: <strong style="color:var(--brass-bright);">${points} points</strong></div>` +
    matches.map(o => `
    <div class="track-card">
      <h4>${o.orderId} <span class="badge ${o.cancelled?'completed':o.status}" style="margin-left:8px;">${o.cancelled?'Cancelled':STAGES.find(s=>s.key===o.status).label}</span></h4>
      <p>${o.items.map(i=>`${i.qty}× ${i.name}`).join(', ')} · ₹${o.total}</p>
      <div class="track-actions">
        <button class="promo-apply" style="padding:6px 12px;font-size:11.5px;" onclick='reorder(${JSON.stringify(o.items).replace(/'/g,"&apos;")})'>Reorder</button>
        ${o.status==='received' && !o.cancelled ? `<button class="cancel-link" style="margin:0;" onclick="cancelOrder('${o.orderId}'); lookupOrders();">Cancel</button>` : ''}
      </div>
    </div>
  `).join('');
}
function reorder(items){
  items.forEach(i => addRawLine(i.id, i.qty, i.price, i.variantLabel));
  updateCartCount();
  showToast('Added your previous order to cart');
  closeAllDrawers();
  openCart();
}

function startNewOrder(){
  closeAllDrawers();
  currentOrderId = null;
  document.getElementById('menu').scrollIntoView({behavior:'smooth'});
}

/* ============ ADMIN / STAFF VIEW ============ */
function goToAdmin(){
  document.getElementById('customerView').classList.add('hide');
  document.getElementById('adminView').classList.add('show');
  window.scrollTo(0,0);
  renderAdmin();
}
function goToCustomer(){
  document.getElementById('adminView').classList.remove('show');
  document.getElementById('customerView').classList.remove('hide');
  window.scrollTo(0,0);
}
function renderStats(){
  const el = document.getElementById('statsBar');
  const active = orders.filter(o=>!o.cancelled);
  const revenue = active.reduce((s,o)=>s+o.total,0);
  const pending = active.filter(o=>o.status==='received' || o.status==='preparing').length;
  const ready = active.filter(o=>o.status==='ready').length;
  el.innerHTML = `
    <div class="stat-card"><div class="num">${active.length}</div><div class="lbl">Total orders</div></div>
    <div class="stat-card"><div class="num">₹${revenue}</div><div class="lbl">Revenue</div></div>
    <div class="stat-card"><div class="num">${pending}</div><div class="lbl">In progress</div></div>
    <div class="stat-card"><div class="num">${ready}</div><div class="lbl">Ready</div></div>
  `;
}
function renderTopSellers(){
  const el = document.getElementById('topSellers');
  if(!el) return;
  const counts = {};
  orders.filter(o=>!o.cancelled).forEach(o => o.items.forEach(i => { counts[i.name] = (counts[i.name]||0) + i.qty; }));
  const rows = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(rows.length===0){ el.innerHTML = '<p class="admin-empty" style="padding:20px;">No sales yet today.</p>'; return; }
  const max = rows[0][1];
  el.innerHTML = rows.map(([name,qty])=>`
    <div class="seller-row">
      <span class="seller-name">${name}</span>
      <div class="seller-bar-track"><div class="seller-bar" style="width:${(qty/max*100).toFixed(0)}%"></div></div>
      <span class="seller-qty">${qty}</span>
    </div>
  `).join('');
}
function renderPeakHours(){
  const el = document.getElementById('peakHours');
  if(!el) return;
  const active = orders.filter(o=>!o.cancelled);
  if(active.length===0){ el.innerHTML = '<p class="admin-empty" style="padding:20px;">No orders yet today.</p>'; return; }
  const byHour = {};
  active.forEach(o=>{ const h = o.placedAt.getHours(); byHour[h] = (byHour[h]||0)+1; });
  const hours = Object.keys(byHour).map(Number).sort((a,b)=>a-b);
  const max = Math.max(...hours.map(h=>byHour[h]));
  el.innerHTML = hours.map(h=>{
    const label = h===0 ? '12am' : h<12 ? h+'am' : h===12 ? '12pm' : (h-12)+'pm';
    return `
    <div class="seller-row">
      <span class="seller-name">${label}</span>
      <div class="seller-bar-track"><div class="seller-bar" style="width:${(byHour[h]/max*100).toFixed(0)}%"></div></div>
      <span class="seller-qty">${byHour[h]}</span>
    </div>`;
  }).join('');
}
function renderInventory(){
  const el = document.getElementById('inventoryList');
  if(!el) return;
  el.innerHTML = MENU.map(m => `
    <div class="inv-row">
      <span class="inv-name">${m.name}</span>
      <button class="filter-btn ${m.available?'':'active'}" onclick="toggleAvailability('${m.id}')">${m.available ? 'Mark sold out' : 'Mark available'}</button>
    </div>
  `).join('');
}
function toggleAvailability(id){
  const m = MENU.find(x=>x.id===id);
  if(!m) return;
  m.available = !m.available;
  renderInventory();
  renderMenu();
  showToast(m.available ? m.name+' is back in stock' : m.name+' marked sold out');
}
function renderFilters(){
  const el = document.getElementById('adminFilters');
  const filters = [{key:'all', label:'All'}, ...STAGES.map(s=>({key:s.key, label:s.label})), {key:'cancelled', label:'Cancelled'}];
  el.innerHTML = filters.map(f => `<button class="filter-btn ${adminFilter===f.key?'active':''}" onclick="setAdminFilter('${f.key}')">${f.label}</button>`).join('');
}
function setAdminFilter(key){ adminFilter = key; renderAdmin(); }
function fulfillLabel(o){
  if(o.fulfillment==='pickup') return 'Pickup';
  if(o.fulfillment==='delivery') return 'Delivery to '+o.address;
  return 'Dine-in · '+o.table;
}
function exportOrdersCSV(){
  if(orders.length===0){ showToast('No orders to export yet'); return; }
  const header = ['Order ID','Name','Phone','Fulfillment','Items','Subtotal','Discount','Total','Status','Placed At'];
  const rows = orders.map(o => [
    o.orderId, o.name, o.phone, o.fulfillment,
    '"' + o.items.map(i=>`${i.qty}x ${i.name}`).join('; ') + '"',
    o.subtotal, o.discount, o.total,
    o.cancelled ? 'cancelled' : o.status,
    o.placedAt.toLocaleString()
  ]);
  const csv = [header.join(','), ...rows.map(r=>r.join(','))].join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ember-oak-orders.csv';
  a.click();
  URL.revokeObjectURL(url);
}
function renderAdmin(){
  renderStats();
  renderFilters();
  renderTopSellers();
  renderPeakHours();
  renderInventory();
  const el = document.getElementById('adminOrders');
  const list = adminFilter==='all' ? orders
    : adminFilter==='cancelled' ? orders.filter(o=>o.cancelled)
    : orders.filter(o=>!o.cancelled && o.status===adminFilter);
  if(list.length===0){
    el.innerHTML = '<div class="admin-empty">No orders in this view yet.</div>';
    return;
  }
  el.innerHTML = list.map(o=>{
    const itemsStr = o.items.map(i=>`${i.qty}× ${i.name}`).join(', ');
    const nextStage = STAGES[STAGES.findIndex(s=>s.key===o.status)+1];
    const time = o.placedAt.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    const isNew = !o.cancelled && (Date.now() - o.placedAt.getTime()) < 15000;
    const promoStr = o.discount>0 ? ` · Promo: ${o.promoCode} (−₹${o.discount})` : '';
    return `
    <div class="order-card ${o.cancelled?'is-cancelled':''}">
      <div class="order-card-top">
        <div>
          <h4>${o.orderId} — ${o.name} ${isNew ? '<span class="new-flag">New</span>' : ''}</h4>
          <div class="order-meta">${time} · ${fulfillLabel(o)} · ${o.phone}</div>
        </div>
        <span class="badge ${o.cancelled?'completed':o.status}">${o.cancelled?'Cancelled':STAGES.find(s=>s.key===o.status).label}</span>
      </div>
      <div class="order-items-list">${itemsStr}${o.notes? ' · Note: '+o.notes : ''}${promoStr} — <strong style="color:var(--cream);">₹${o.total}</strong></div>
      <div class="order-actions">
        ${(!o.cancelled && nextStage) ? `<button class="primary" onclick="staffAdvance('${o.orderId}')">Mark as ${nextStage.label}</button>` : ''}
      </div>
    </div>`;
  }).join('');
}
function staffAdvance(orderId){
  const order = orders.find(o=>o.orderId===orderId);
  if(!order || order.cancelled) return;
  const idx = STAGES.findIndex(s=>s.key===order.status);
  if(idx < STAGES.length-1){
    if(statusTimers[orderId]) statusTimers[orderId].forEach(t=>clearTimeout(t));
    order.status = STAGES[idx+1].key;
    if(currentOrderId===orderId) renderConfirm(orderId);
    renderAdmin();
  }
}

/* ============ INIT ============ */
renderTabs();
renderMenu();
renderAdmin();

setInterval(()=>{
  if(document.getElementById('adminView').classList.contains('show')) renderAdmin();
}, 5000);