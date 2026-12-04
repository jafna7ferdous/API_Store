// Connection to MySQL. Change the password to match your own computer.
const mysql = require('mysql2/promise');

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '', // <-- put your MySQL password here (XAMPP uses an empty one)
  database: 'api_store',
});

module.exports = db;
