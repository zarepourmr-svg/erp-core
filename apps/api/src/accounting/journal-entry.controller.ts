import { Controller, Get, Post, Body, Param, Req, UseInterceptors, BadRequestException } from '@nestjs/common';
import { AccountingService } from './accounting.service';
import { TenantInterceptor } from '../tenancy/tenant.interceptor';

@Controller('journal-entries')
export class JournalEntryController {
  constructor(private readonly accountingService: AccountingService) {}

  @Post()
  @UseInterceptors(TenantInterceptor)
  async create(@Req() req: any, @Body() data: any) {
    return this.accountingService.createJournalEntry(req.tenantId || req.headers['x-tenant-id'], data);
  }

  @Get(':id')
  @UseInterceptors(TenantInterceptor)
  async findOne(@Req() req: any, @Param('id') id: string) {
    return this.accountingService.getJournalEntryById(req.tenantId || req.headers['x-tenant-id'], id);
  }

  @Post(':id/post')
  @UseInterceptors(TenantInterceptor)
  async postEntry(@Req() req: any, @Param('id') id: string) {
    return this.accountingService.postJournalEntry(req.tenantId || req.headers['x-tenant-id'], id);
  }
}