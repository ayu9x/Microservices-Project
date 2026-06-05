require('dotenv').config();
const express = require('express');
const { connectRabbitMQ } = require('./rabbitmq');

const app = express();
app.use(express.json());

connectRabbitMQ().catch(console.error);

app.get('/health', (req, res) => {
  res.json({ status: 'Notification Service is running' });
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => console.log(`Notification Service listening on port ${PORT}`));
