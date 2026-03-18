let cart = JSON.parse(localStorage.getItem('cart')) || [];

function addToCart(product) {
  const id = product._id || product.id;
  const sale = Number(product.sale) || 0;

  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const existing = cart.find(p => (p._id || p.id) === id);

  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
  } else {
    cart.push({ ...product, _id: id, sale, quantity: 1 });
  }

  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  alert('Toegevoegd aan winkelmand');
}


function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  const count = cart.reduce((sum, p) => sum + (p.quantity || 1), 0);
  const el = document.getElementById('cart-count');
  if (el) el.textContent = String(count);
}

updateCartCount();

