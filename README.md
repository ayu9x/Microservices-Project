# Microservices Learning Project

This project is a fully functional, event-driven microservices architecture built from scratch using Node.js and Express. It was designed to demonstrate core microservice concepts including synchronous REST communication, asynchronous message brokering, containerization, and horizontal scalability.

## Architecture Overview

The system consists of four independent microservices, backed by robust infrastructure:

### 1. Auth Service (Port: 3001)
- **Responsibility:** Handles user registration and authentication.
- **Data Store:** PostgreSQL (for persisting users) & Redis (configured for session caching).
- **Communication:** Publishes `UserCreated` events asynchronously to RabbitMQ when a new user registers.

### 2. User Service (Port: 3002)
- **Responsibility:** Manages user profiles.
- **Data Store:** PostgreSQL (for persisting user profiles).
- **Communication:** Listens to RabbitMQ for `UserCreated` events to automatically initialize profiles. Exposes REST endpoints to retrieve and update profile data.

### 3. Payment Service (Port: 3003)
- **Responsibility:** Simulates processing financial transactions.
- **Communication:** Accepts payment requests via REST. Asynchronously publishes `PaymentCompleted` or `PaymentFailed` events to RabbitMQ based on a simulated success rate.

### 4. Notification Service (Port: 3004)
- **Responsibility:** An event-driven worker that sends emails and receipts.
- **Communication:** Consumes events from both the User and Payment services. It implements the **Competing Consumers (Work Queue)** pattern to ensure that if the service is horizontally scaled, events are perfectly load-balanced and processed exactly once.

## Infrastructure
- **PostgreSQL:** Primary relational database.
- **RabbitMQ:** Message broker driving all async communication via fanout exchanges and shared durable queues.
- **Redis:** In-memory data structure store.
- **Docker & Docker Compose:** Used to containerize the services and orchestrate the local development environment.
- **Kubernetes:** A production-ready manifest (`k8s/microservices.yaml`) is included to deploy the stack to a K8s cluster.

## Prerequisites
- **Docker Desktop** (or Docker engine with Docker Compose) installed and running.

## How to Run

1. **Build and Start the Stack:**
   Navigate to the project root directory and run:
   ```bash
   docker compose up --build -d
   ```

2. **Test Scalability:**
   To see RabbitMQ load-balance work across multiple consumers, scale the notification service to 3 instances:
   ```bash
   docker compose up -d --scale notification-service=3
   ```

## Testing the Event Flow

Once the stack is running, you can test the communication flow using `curl` or Postman.

### 1. Test User Registration
This will create a user in the Auth DB, publish an event, create a profile in the User DB, and trigger a Welcome Email from the Notification Service.
```bash
curl -X POST http://localhost:3001/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com", "password":"password123"}'
```

### 2. Test Payment Processing
This will trigger the payment logic and fire off a receipt email from the Notification Service.
```bash
curl -X POST http://localhost:3003/payments \
  -H "Content-Type: application/json" \
  -d '{"authId": 1, "amount": 49.99}'
```

### 3. View the Logs
To watch the asynchronous messaging in action, check the logs of your services:
```bash
docker compose logs -f notification-service
```
*(If you scaled the service, you will see the logs distributed among the different container instances in a round-robin fashion).*

## Kubernetes Deployment
If your environment supports Kubernetes (and is not restricted by local IT AppLocker policies), you can deploy the entire stack to your cluster using:
```bash
kubectl apply -f k8s/microservices.yaml
```
