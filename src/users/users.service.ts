import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, BadRequestException } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { DbService } from '../db/db.service';

export interface User {
  id: number;
  balance: string;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DbService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async getUser(userId: number): Promise<User> {
    const cacheKey = `user:${userId}`;
    const cached = await this.cache.get<User>(cacheKey);

    if (cached) {
      return cached;
    }

    const res = await this.db.query<User>('SELECT id, balance::text as balance FROM users WHERE id = $1', [userId]);

    if (res.rowCount === 0) {
      throw new BadRequestException('User not found');
    }

    const user = res.rows[0];

    await this.cache.set(cacheKey, user, 10_000);
    
    return user;
  }

  async payByUser(userId: number, amount: number): Promise<User> {
    if (amount <= 0) throw new BadRequestException('Amount must be positive');

    return this.db.withTransaction<User>(async (client) => {
      // lock user row; create if not exists
      const userRes = await client.query<User>('SELECT id, balance::text as balance FROM users WHERE id = $1 FOR UPDATE', [userId]);
      if (userRes.rowCount === 0) {
        throw new BadRequestException('User not found');
      }
      const currentBalance = Number(userRes.rows[0].balance);

      if (currentBalance < amount) {
        throw new BadRequestException('Insufficient funds');
      }

      await client.query(
        'INSERT INTO payment_history (user_id, action, amount) VALUES ($1, $2, $3)',
        [userId, 'debit', amount],
      );

      const sumRes = await client.query<{ sum: string }>(
        "SELECT COALESCE(SUM(CASE WHEN action='credit' THEN amount WHEN action='debit' THEN -amount ELSE 0 END), 0)::text AS sum FROM payment_history WHERE user_id = $1",
        [userId],
      );
      const sum = sumRes.rows[0]?.sum ?? '0.00';
      const updated = await client.query<User>(
        'UPDATE users SET balance = $2 WHERE id = $1 RETURNING id, balance::text as balance',
        [userId, sum],
      );
      const user = updated.rows[0];
      
      await this.cache.set(`user:${userId}`, user, 10_000);
      return user;
    });
  }

  async resetBalance(userId: number, balance: number): Promise<User> {
    return this.db.withTransaction<User>(async (client) => {
      // Check if user exists
      const userRes = await client.query<User>('SELECT id FROM users WHERE id = $1', [userId]);
      if (userRes.rowCount === 0) {
        throw new BadRequestException('User not found');
      }

      // Clear payment history
      await client.query('DELETE FROM payment_history WHERE user_id = $1', [userId]);
      
      // Set balance
      await client.query(
        'UPDATE users SET balance = $2 WHERE id = $1',
        [userId, balance],
      );

      // If balance > 0, add a credit entry to maintain consistency
      if (balance > 0) {
        await client.query(
          'INSERT INTO payment_history (user_id, action, amount) VALUES ($1, $2, $3)',
          [userId, 'credit', balance],
        );
      }
      
      const res = await client.query<User>(
        'SELECT id, balance::text as balance FROM users WHERE id = $1',
        [userId],
      );
      
      const user = res.rows[0];
      await this.cache.set(`user:${userId}`, user, 10_000);
      return user;
    });
  }
}


