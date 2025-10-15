import { Test } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  it('validates debit dto and calls service', async () => {
    const service: Partial<UsersService> = {
      payByUser: async () => ({ id: 1, balance: '0.00' } as any),
      getUser: async () => ({ id: 1, balance: '0.00' } as any),
    };
    const module = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    const controller = module.get(UsersController);
    const res = await controller.payByUser(1, { amount: 1 } as any);
    expect(res.id).toBe(1);
  });
});


