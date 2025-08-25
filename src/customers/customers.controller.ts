import { Controller, Get, Param, Post, Body, UseGuards, Query } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiSecurity } from '@nestjs/swagger';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { TransactionsService } from '../transactions/transactions.service';
import { ListOptionsDto } from './dto/list-transaction-query.dto';

@ApiTags('customers')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly transactionsService: TransactionsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create customer' })
  create(@Body() dto: CreateCustomerDto) {
    return this.customersService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch customer details + balance' })
  async getOne(@Param('id') id: string) {
    const c = await this.customersService.findById(id);
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      wallet_balance: c.walletBalance,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
    };
  }

  @Get(':id/transactions')
  @ApiOperation({ summary: 'Fetch transaction history (newest first)' })
  async history(
    @Param('id') id: string,
   @Query() query: ListOptionsDto,
  ) {
    const result = await this.transactionsService.listForCustomer(id, query);
    return result;
  }
}
