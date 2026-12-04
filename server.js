// Back end: serves the web pages and handles the API requests.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const PORT = 3000;
const PUBLIC_FOLDER = path.join(__dirname, 'public');
const CONTENT_TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

// Sends a JSON reply, so every handler answers in the same way.
function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Reads the JSON that the browser sent with a request.
async function readBody(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10000) throw new Error('Request too large');
  }
  try {
    return JSON.parse(text || '{}') || {};
  } catch {
    return {};
  }
}

// Turns a password into a salted hash, so the real password is never stored.
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

// Finds which user owns the login token. Returns null if not logged in.
async function getUserId(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const [rows] = await db.execute('SELECT user_id FROM sessions WHERE token = ?', [token]);
  return rows.length ? rows[0].user_id : null;
}

// CREATE a new user account.
async function register(req, res) {
  const { username, email, password } = await readBody(req);
  if (!username || !email || !password || String(password).length < 6) {
    return sendJson(res, 400, { message: 'Fill all fields. Password needs 6+ characters.' });
  }
  try {
    await db.execute(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [String(username), String(email), hashPassword(String(password))]
    );
    sendJson(res, 201, { message: 'Account created' });
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error;
    sendJson(res, 409, { message: 'Username or email already used' });
  }
}

// Checks username and password, then creates a login session.
async function login(req, res) {
  const { username, password } = await readBody(req);
  const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [String(username || '')]);
  const user = rows[0];
  const salt = user && user.password_hash.split(':')[0];

  if (!user || hashPassword(String(password || ''), salt) !== user.password_hash) {
    return sendJson(res, 401, { message: 'Wrong username or password' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  await db.execute('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, user.id]);
  sendJson(res, 200, { token, username: user.username });
}

// Deletes the session so the token stops working.
async function logout(req, res) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  await db.execute('DELETE FROM sessions WHERE token = ?', [token]);
  sendJson(res, 200, { message: 'Logged out' });
}

// Handles the cart: this is where all four CRUD operations happen.
async function handleCart(req, res, itemId) {
  const userId = await getUserId(req);
  if (!userId) return sendJson(res, 401, { message: 'Please log in first' });

  // READ
  if (req.method === 'GET' && !itemId) {
    const [rows] = await db.execute('SELECT * FROM cart_items WHERE user_id = ?', [userId]);
    return sendJson(res, 200, rows);
  }

  // CREATE (adding the same product again increases its quantity)
  if (req.method === 'POST' && !itemId) {
    const { productId, title, price } = await readBody(req);
    if (!Number.isInteger(productId) || !title || !(price > 0)) {
      return sendJson(res, 400, { message: 'Invalid product' });
    }
    const [rows] = await db.execute(
      'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?', [userId, productId]
    );
    if (rows.length) {
      await db.execute('UPDATE cart_items SET quantity = quantity + 1 WHERE id = ?', [rows[0].id]);
    } else {
      await db.execute(
        'INSERT INTO cart_items (user_id, product_id, title, price) VALUES (?, ?, ?, ?)',
        [userId, productId, String(title), price]
      );
    }
    return sendJson(res, 201, { message: 'Added to cart' });
  }

  // UPDATE the quantity
  if (req.method === 'PUT' && itemId) {
    const { quantity } = await readBody(req);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return sendJson(res, 400, { message: 'Quantity must be from 1 to 99' });
    }
    await db.execute(
      'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [quantity, itemId, userId]
    );
    return sendJson(res, 200, { message: 'Quantity updated' });
  }

  // DELETE an item
  if (req.method === 'DELETE' && itemId) {
    await db.execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [itemId, userId]);
    return sendJson(res, 200, { message: 'Item removed' });
  }

  sendJson(res, 404, { message: 'Not found' });
}

// Sends an HTML, CSS or JS file from the public folder.
function serveFile(urlPath, res) {
  const filePath = path.join(PUBLIC_FOLDER, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_FOLDER + path.sep)) return sendJson(res, 404, { message: 'Not found' });

  fs.readFile(filePath, (error, content) => {
    if (error) return sendJson(res, 404, { message: 'Not found' });
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(filePath)] || 'text/plain' });
    res.end(content);
  });
}

// Decides which function should handle each request.
http.createServer(async (req, res) => {
  try {
    const urlPath = req.url.split('?')[0];
    const cartMatch = urlPath.match(/^\/api\/cart(?:\/(\d+))?$/);

    if (req.method === 'POST' && urlPath === '/api/register') return await register(req, res);
    if (req.method === 'POST' && urlPath === '/api/login') return await login(req, res);
    if (req.method === 'POST' && urlPath === '/api/logout') return await logout(req, res);
    if (cartMatch) return await handleCart(req, res, cartMatch[1]);
    serveFile(urlPath, res);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { message: 'Server error. Check the terminal.' });
  }
}).listen(PORT, () => console.log(`Open http://localhost:${PORT}`));
