const amqp = require('amqplib');
const pool = require('./db');

let channel;

async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    console.log('Connected to RabbitMQ');

    const exchange = 'user_events';
    await channel.assertExchange(exchange, 'fanout', { durable: true });

    const q = await channel.assertQueue('', { exclusive: true });
    console.log(" [*] Waiting for messages in %s", q.queue);
    
    channel.bindQueue(q.queue, exchange, '');

    channel.consume(q.queue, async (msg) => {
      if (msg.content) {
        const content = JSON.parse(msg.content.toString());
        if (content.event === 'UserCreated') {
          console.log(" [x] Received UserCreated event:", content.data);
          const { id, email } = content.data;
          try {
            await pool.query(
              'INSERT INTO user_profiles (auth_id, email, full_name) VALUES ($1, $2, $3)',
              [id, email, '']
            );
            console.log('User profile created in DB');
          } catch (err) {
            console.error('Error creating user profile', err);
          }
        }
      }
    }, { noAck: true });

  } catch (error) {
    console.error('RabbitMQ connection error:', error);
    setTimeout(connectRabbitMQ, 5000);
  }
}

module.exports = { connectRabbitMQ };
