require('dotenv').config();
const express = require('express');
const { connectRabbitMQ, getChannel } = require('./rabbitmq');

const app = express();
app.use(express.json());

connectRabbitMQ().catch(console.error);

app.post('/payments', async (req, res) => {
  const { authId, amount } = req.body;
  if (!authId || !amount) return res.status(400).json({ error: 'Auth ID and amount required' });

  const isSuccess = Math.random() > 0.2;
  const paymentEvent = {
    event: isSuccess ? 'PaymentCompleted' : 'PaymentFailed',
    data: { authId, amount, timestamp: new Date() }
  };

  const channel = getChannel();
  if (channel) {
    const exchange = 'payment_events';
    await channel.assertExchange(exchange, 'fanout', { durable: true });
    channel.publish(exchange, '', Buffer.from(JSON.stringify(paymentEvent)));
  }

  if (isSuccess) res.status(200).json({ message: 'Payment processed successfully', payment: paymentEvent.data });
  else res.status(400).json({ error: 'Payment failed' });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`Payment Service listening on port ${PORT}`));
