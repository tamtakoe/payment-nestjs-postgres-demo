# Payment Service

NestJS web server with PostgreSQL for user balance management and payment processing.

## Features

- User balance management with transaction history
- Payment processing with balance recalculation
- PostgreSQL database with raw SQL queries
- In-memory caching for user data
- Input validation and error handling
- Comprehensive test coverage

## API Endpoints

- `GET /users/:id` - Get user by ID
- `POST /users/:id/pay` - Process payment (debit from balance)
- `POST /users/:id/reset-balance` - Reset user balance (for testing)

## Quick Start

### Docker (Recommended)

```bash
# Start the application with PostgreSQL
docker compose up --build

# API will be available at http://localhost:3000
```

### Local Development

1. Install dependencies:
```bash
npm install
```

2. Start PostgreSQL locally and set environment variables:
```bash
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=app
```

3. Run the application:
```bash
npm run start:dev
```

## Testing

### Unit Tests
```bash
npm run test
```

### E2E Tests (requires PostgreSQL)
```bash
# Using Docker
npm run test:e2e:docker

# Using local PostgreSQL
npm run test:e2e
```

## Environment Variables

- `DB_HOST` - PostgreSQL host (default: localhost)
- `DB_PORT` - PostgreSQL port (default: 5432)
- `DB_USER` - PostgreSQL username (default: postgres)
- `DB_PASSWORD` - PostgreSQL password (default: postgres)
- `DB_NAME` - Database name (default: app)
- `PORT` - Application port (default: 3000)

## Database Schema

- `users` table: `id` (INT PRIMARY KEY), `balance` (NUMERIC)
- `payment_history` table: `id`, `user_id`, `action`, `amount`, `ts`

The system automatically creates tables and seeds user with ID 1 on startup.