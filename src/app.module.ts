import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { UsersModule } from './users/users.module';
import { DbModule } from './db/db.module';
import { DbService } from './db/db.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true, ttl: 10_000 }),
    DbModule,
    UsersModule,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(private readonly db: DbService) {}

  async onModuleInit() {
    // Only initialize if tables don't exist
    const tableCheck = await this.db.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      try {
        // create tables and seed user 1
        await this.db.query(
          `CREATE TABLE users (
            id INT PRIMARY KEY,
            balance NUMERIC(20,2) NOT NULL DEFAULT 0
          );`
        );
        await this.db.query(
          `CREATE TABLE payment_history (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            action VARCHAR(16) NOT NULL,
            amount NUMERIC(20,2) NOT NULL,
            ts TIMESTAMPTZ NOT NULL DEFAULT now()
          );`
        );
        
        // Create index for faster queries by user_id
        await this.db.query(`
          CREATE INDEX idx_payment_history_user_id ON payment_history(user_id);
        `);
        
        // Create user with zero balance
        await this.db.query(`INSERT INTO users (id, balance) VALUES (1, 0);`);
        
        // Add credit transaction to give user 200 balance
        await this.db.query(`
          INSERT INTO payment_history (user_id, action, amount) 
          VALUES (1, 'credit', 200);
        `);
        
        // Update user balance based on payment history
        await this.db.query(`
          UPDATE users 
          SET balance = (
            SELECT COALESCE(SUM(CASE WHEN action='credit' THEN amount WHEN action='debit' THEN -amount ELSE 0 END), 0)
            FROM payment_history 
            WHERE user_id = 1
          )
          WHERE id = 1;
        `);
      } catch (error) {
        // Tables might already exist, ignore the error
        console.log('Tables already exist or error during creation:', error.message);
      }
    }
  }
}
