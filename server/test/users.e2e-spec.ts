import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../src/entities/user.entity';
import { PaymentHistory } from '../src/entities/payment-history.entity';

describe('Users (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_TYPE = 'better-sqlite3';
    process.env.DB_HOST = '';
    process.env.DB_PORT = '';
    process.env.DB_USER = '';
    process.env.DB_PASSWORD = '';
    process.env.DB_NAME = ':memory:';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forRoot({ type: 'better-sqlite3', database: ':memory:', entities: [User, PaymentHistory], synchronize: true }),
      ],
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

  it('POST /users/1/debit fails on insufficient funds', async () => {
    const res = await request(app.getHttpServer())
      .post('/users/1/debit')
      .send({ amount: 100 });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});


