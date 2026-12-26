import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseInterceptors, BadRequestException } from '@nestjs/common';
import { AccountingService } from './accounting.service';
import { TenantInterceptor } from '../tenancy/tenant.interceptor';

@Controller('accounts')
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

   @Get()
  @UseInterceptors(TenantInterceptor)
  async getAccounts(@Req() req: any) {
    const tenantId = req.tenantId || req.headers['x-tenant-id'];
    console.log('🔍 tenantId دریافت شده در کنترلر:', tenantId);
    return this.accountingService.getAccounts(tenantId);
  }

  @Get('tree')
  @UseInterceptors(TenantInterceptor)
  async getAccountsTree(@Req() req: any) {
    return this.accountingService.getAccountsTree(req.tenantId || req.headers['x-tenant-id']);
  }

  @Post()
  @UseInterceptors(TenantInterceptor)
  async createAccount(@Req() req: any, @Body() dto: any) {
    return this.accountingService.createAccount(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Put(':id')
  @UseInterceptors(TenantInterceptor)
  async updateAccount(@Req() req: any, @Param('id') id: string, @Body() dto: any) {
    return this.accountingService.updateAccount(req.tenantId || req.headers['x-tenant-id'], id, dto);
  }

  @Delete(':id')
  @UseInterceptors(TenantInterceptor)
  async deleteAccount(@Req() req: any, @Param('id') id: string) {
    return this.accountingService.deleteAccount(req.tenantId || req.headers['x-tenant-id'], id);
  }
}
