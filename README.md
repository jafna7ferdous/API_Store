# My API Store

A simple phone store: register, log in, search phones, and manage a cart.
Built with HTML, CSS, JavaScript, Node.js and MySQL.

## How to run
1. Install Node.js (nodejs.org) and MySQL (or XAMPP, then start MySQL).
2. Run `database.sql` in MySQL Workbench or phpMyAdmin.
3. Put your MySQL password in `db.js`.
4. In this folder run `npm install`, then `npm start`.
5. Open http://localhost:3000 (do not double-click the HTML files).

## CRUD (see server.js and public/js/store.js)
| Operation | Request | Query | Button |
|---|---|---|---|
| Create | POST /api/cart | INSERT | Add to Cart |
| Read | GET /api/cart | SELECT | My Cart list |
| Update | PUT /api/cart/:id | UPDATE | + and - |
| Delete | DELETE /api/cart/:id | DELETE | Remove |

All queries use `?` placeholders, which prevents SQL injection.

## ER diagram
![ER diagram](er-diagram.png)

