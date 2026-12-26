import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseInterceptors, BadRequestException } from '@nestjs/common';
import { AccountingService } from './accounting.service';
import { TenantInterceptor } from '../tenancy/tenant.interceptor';

@Controller('detail-accounts')
export class DetailAccountController {
  constructor(private readonly accountingService: AccountingService) {}

  @Get()
  @UseInterceptors(TenantInterceptor)
  async getDetailAccounts(@Req() req: any) {
    return this.accountingService.getDetailAccounts(req.tenantId || req.headers['x-tenant-id']);
  }

  @Post()
  @UseInterceptors(TenantInterceptor)
  async createDetailAccount(@Req() req: any, @Body() dto: any) {
    return this.accountingService.createDetailAccount(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Put(':id')
  @UseInterceptors(TenantInterceptor)
  async updateDetailAccount(@Req() req: any, @Param('id') id: string, @Body() dto: any) {
    return this.accountingService.updateDetailAccount(req.tenantId || req.headers['x-tenant-id'], id, dto);
  }

  @Delete(':id')
  @UseInterceptors(TenantInterceptor)
  async deleteDetailAccount(@Req() req: any, @Param('id') id: string) {
    return this.accountingService.deleteDetailAccount(req.tenantId || req.headers['x-tenant-id'], id);
  }

  @Post('map')
  @UseInterceptors(TenantInterceptor)
  async mapDetailToAccount(@Req() req: any, @Body() dto: any) {
    return this.accountingService.mapDetailToAccount(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Get('account/:accountId')
  @UseInterceptors(TenantInterceptor)
  async getDetailsByAccount(@Req() req: any, @Param('accountId') accountId: string) {
    return this.accountingService.getDetailsByAccount(req.tenantId || req.headers['x-tenant-id'], accountId);
  }

  @Delete('account/:accountId/detail/:detailAccountId')
  @UseInterceptors(TenantInterceptor)
  async unmapDetailFromAccount(@Req() req: any, @Param('accountId') accountId: string, @Param('detailAccountId') detailAccountId: string) {
    return this.accountingService.unmapDetailFromAccount(req.tenantId || req.headers['x-tenant-id'], accountId, detailAccountId);
  }
}