require('dotenv').config();
const express = require('express');
const pool = require('./db');
const { connectRabbitMQ } = require('./rabbitmq');

const app = express();
app.use(express.json());

const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      id SERIAL PRIMARY KEY,
      auth_id INTEGER UNIQUE NOT NULL,
      email VARCHAR(255) NOT NULL,
      full_name VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

initDB().catch(console.error);
connectRabbitMQ().catch(console.error);

app.get('/users/:authId', async (req, res) => {
  try {
    const { authId } = req.params;
    const result = await pool.query('SELECT * FROM user_profiles WHERE auth_id = $1', [authId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User profile not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/users/:authId', async (req, res) => {
  try {
    const { authId } = req.params;
    const { full_name } = req.body;
    const result = await pool.query(
      'UPDATE user_profiles SET full_name = $1 WHERE auth_id = $2 RETURNING *',
      [full_name, authId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User profile not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`User Service listening on port ${PORT}`));
