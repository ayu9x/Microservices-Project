const amqp = require('amqplib');

async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();
    console.log('Connected to RabbitMQ');

    // Consume User Events
    await channel.assertExchange('user_events', 'fanout', { durable: true });
    const userQ = await channel.assertQueue('notification_user_queue', { durable: true });
    channel.bindQueue(userQ.queue, 'user_events', '');

    channel.consume(userQ.queue, (msg) => {
      if (msg.content) {
        const content = JSON.parse(msg.content.toString());
        if (content.event === 'UserCreated') {
          console.log(`[Notification] Sending Welcome Email to: ${content.data.email}`);
        }
      }
    }, { noAck: true });

    // Consume Payment Events
    await channel.assertExchange('payment_events', 'fanout', { durable: true });
    const paymentQ = await channel.assertQueue('notification_payment_queue', { durable: true });
    channel.bindQueue(paymentQ.queue, 'payment_events', '');

    channel.consume(paymentQ.queue, (msg) => {
      if (msg.content) {
        const content = JSON.parse(msg.content.toString());
        if (content.event === 'PaymentCompleted') {
          console.log(`[Notification] Sending Payment Receipt for Auth ID: ${content.data.authId}, Amount: $${content.data.amount}`);
        } else if (content.event === 'PaymentFailed') {
          console.log(`[Notification] Sending Payment Failure Alert for Auth ID: ${content.data.authId}`);
        }
      }
    }, { noAck: true });

  } catch (error) {
    console.error('RabbitMQ connection error:', error);
    setTimeout(connectRabbitMQ, 5000);
  }
}

module.exports = { connectRabbitMQ };
