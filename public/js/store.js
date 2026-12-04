// Store page: shows phones from a public API and manages the cart.
const PRODUCT_API = 'https://dummyjson.com/products/category/smartphones';
const FIRST_SHOWN = 6;
let allProducts = [];

// Creates an HTML element with text, to avoid repeating the same lines.
function createElement(tag, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// Creates a button that runs an action and shows any error.
function createButton(label, action) {
  const button = createElement('button', label);
  button.addEventListener('click', async () => {
    try {
      showMessage('');
      await action();
    } catch (error) {
      handleError(error);
    }
  });
  return button;
}

// Sends the user to login if the session is invalid, otherwise shows the error.
function handleError(error) {
  if (error.status === 401) return goToLogin();
  showMessage(error.message);
}

// Clears the saved login and opens the login page.
function goToLogin() {
  localStorage.clear();
  window.location.replace('login.html');
}

// Draws the product cards.
function showProducts(products, showEverything = false) {
  const list = document.getElementById('product-list');
  list.replaceChildren();

  products.slice(0, showEverything ? products.length : FIRST_SHOWN).forEach((product) => {
    const card = createElement('div');
    card.className = 'card';
    const image = createElement('img');
    image.src = product.thumbnail;
    image.alt = product.title;
    card.append(
      image,
      createElement('h3', product.title),
      createElement('p', `$${product.price}`),
      createButton('Details', () => showDetails(product)),
      createButton('Add to Cart', () => addToCart(product))
    );
    list.append(card);
  });

  if (!products.length) list.append(createElement('p', 'No phones found.'));
  document.getElementById('show-all-button').hidden = showEverything || products.length <= FIRST_SHOWN;
}

// Opens the popup with more information about one phone.
function showDetails(product) {
  document.getElementById('details-title').textContent = product.title;
  document.getElementById('details-text').textContent =
    `${product.description} Rating: ${product.rating}`;
  document.getElementById('details-box').showModal();
}

// Returns only the products that match the search box.
function getSearchResults() {
  const searchText = getValue('search-input').toLowerCase();
  return allProducts.filter((product) => product.title.toLowerCase().includes(searchText));
}

// Gets the phones using the Fetch API.
async function loadProducts() {
  try {
    const response = await fetch(PRODUCT_API);
    if (!response.ok) throw new Error('Product request failed');
    allProducts = (await response.json()).products;
    showProducts(allProducts);
  } catch (error) {
    showMessage('Could not load phones. Check your internet connection.');
  }
}

// CREATE: adds a phone to the cart.
async function addToCart(product) {
  await apiRequest('/api/cart', 'POST', {
    productId: product.id,
    title: product.title,
    price: product.price,
  });
  await loadCart();
}

// UPDATE: changes the quantity of one cart item.
async function changeQuantity(item, quantity) {
  await apiRequest(`/api/cart/${item.id}`, 'PUT', { quantity });
  await loadCart();
}

// DELETE: removes one item from the cart.
async function removeItem(item) {
  await apiRequest(`/api/cart/${item.id}`, 'DELETE');
  await loadCart();
}

// READ: shows the saved cart and its total price.
async function loadCart() {
  try {
    const items = await apiRequest('/api/cart');
    const list = document.getElementById('cart-list');
    list.replaceChildren();
    let total = 0;

    items.forEach((item) => {
      total += item.price * item.quantity;
      const row = createElement('li');
      row.append(
        createElement('span', `${item.title} - $${item.price} x ${item.quantity}`),
        createButton('-', () => changeQuantity(item, Math.max(1, item.quantity - 1))),
        createButton('+', () => changeQuantity(item, item.quantity + 1)),
        createButton('Remove', () => removeItem(item))
      );
      list.append(row);
    });

    if (!items.length) list.append(createElement('li', 'Your cart is empty.'));
    document.getElementById('cart-total').textContent = `Total: $${total.toFixed(2)}`;
    document.body.hidden = false; // show the page only after the login is confirmed
  } catch (error) {
    document.body.hidden = error.status === 401;
    handleError(error);
  }
}

// Ends the session on the server and in the browser.
async function logout() {
  try {
    await apiRequest('/api/logout', 'POST');
    goToLogin();
  } catch (error) {
    handleError(error);
  }
}

// Sets up the page, but only for logged-in users.
function startStore() {
  if (!localStorage.getItem('token')) return goToLogin();

  document.getElementById('welcome').textContent = `Hi, ${localStorage.getItem('username')} `;
  document.getElementById('logout-button').addEventListener('click', logout);
  document.getElementById('search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    showProducts(getSearchResults());
  });
  document.getElementById('show-all-button').addEventListener('click', () => {
    showProducts(getSearchResults(), true);
  });

  loadCart();
  loadProducts();
}

startStore();
