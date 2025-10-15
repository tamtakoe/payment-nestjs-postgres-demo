import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Users (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Set test database environment variables
    process.env.DB_HOST = process.env.DB_HOST || 'localhost';
    process.env.DB_PORT = process.env.DB_PORT || '5432';
    process.env.DB_USER = process.env.DB_USER || 'postgres';
    process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'postgres';
    process.env.DB_NAME = process.env.DB_NAME || 'app';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /users/1 returns user', async () => {
    const res = await request(app.getHttpServer()).get('/users/1');
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
    expect(res.body).toHaveProperty('balance');
  });

  it('GET /users/999 returns error when user does not exist', async () => {
    const res = await request(app.getHttpServer()).get('/users/999');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('User not found');
  });

  it('POST /users/1/pay fails on insufficient funds', async () => {
    const res = await request(app.getHttpServer())
      .post('/users/1/pay')
      .send({ amount: 300 });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('POST /users/1/pay fails on negative amount', async () => {
    const res = await request(app.getHttpServer())
      .post('/users/1/pay')
      .send({ amount: -10 });
    expect(res.status).toBe(400);
  });

  it('POST /users/1/pay success - reduces balance by half', async () => {
    // Reset user completely (clear history and set balance to 200)
    const resetRes = await request(app.getHttpServer())
      .post('/users/1/reset-balance')
      .send({ balance: 200 });
    
    // First, get current balance
    const getUserRes = await request(app.getHttpServer()).get('/users/1');
    expect(getUserRes.status).toBe(200);
    const currentBalance = parseFloat(getUserRes.body.balance);
    console.log('Current balance:', currentBalance);
    
    const paymentAmount = 100;
    const payRes = await request(app.getHttpServer())
      .post('/users/1/pay')
      .send({ amount: paymentAmount });
    
    console.log('Payment response:', payRes.status, payRes.body);
    
    expect(payRes.status).toBe(201);
    expect(payRes.body).toHaveProperty('id', 1);
    expect(payRes.body).toHaveProperty('balance');
    expect(payRes.body.balance).toBe('100.00'); // 200 - 100 = 100
  });

  it('POST /users/999/pay fails when user does not exist and does not create user', async () => {
    const res = await request(app.getHttpServer())
      .post('/users/999/pay')
      .send({ amount: 10 });
    expect(res.status).toBeGreaterThanOrEqual(400);
    // Confirm user 999 still does not exist
    const res2 = await request(app.getHttpServer()).get('/users/999');
    expect(res2.status).toBe(400);
    expect(res2.body.message).toBe('User not found');
  });

});


