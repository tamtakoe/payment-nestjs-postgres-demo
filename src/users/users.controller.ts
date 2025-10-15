import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { IsNumber, IsPositive } from 'class-validator';

class DebitDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;
}

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  async getUser(@Param('id', ParseIntPipe) id: number) {
    const user = await this.usersService.getUser(id);
    return user;
  }

  @Post(':id/pay')
  async payByUser(@Param('id', ParseIntPipe) id: number, @Body() dto: DebitDto) {
    const user = await this.usersService.payByUser(id, dto.amount);
    return { id: user.id, balance: user.balance };
  }

  @Post(':id/reset-balance')
  async resetBalance(@Param('id', ParseIntPipe) id: number, @Body() dto: { balance: number }) {
    const user = await this.usersService.resetBalance(id, dto.balance);
    return { id: user.id, balance: user.balance };
  }
}


