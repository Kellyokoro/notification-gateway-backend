const { Pool } = require('pg')
require('dotenv').config()

const pool = new Pool ({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,  // Correct: references 'notification_system' from .env
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
})

pool.connect((err, client, release) => {
  if (err) {
    return console.error('❌ Error acquiring client', err.stack);
  }
  console.log('✅ Database connected successfully');
  release()
})


module.exports = {
  query: (text, params) => pool.query(text, params),
}