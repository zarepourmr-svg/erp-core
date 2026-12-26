import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseInterceptors, Query } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { TenantInterceptor } from '../tenancy/tenant.interceptor';

@Controller()
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // --- انبارها ---
  @Get('warehouses')
  @UseInterceptors(TenantInterceptor)
  async getWarehouses(@Req() req: any) {
    const tenantId = req.tenantId || req.headers['x-tenant-id'];
    console.log('🔍 [DEBUG] Tenant ID دریافت شده:', tenantId);
    console.log('🔍 [DEBUG] هدرهای درخواست:', req.headers);
    return this.inventoryService.getWarehouses(tenantId);
  }

  @Post('warehouses')
  @UseInterceptors(TenantInterceptor)
  async createWarehouse(@Req() req: any, @Body() dto: any) {
    return this.inventoryService.createWarehouse(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Put('warehouses/:id')
  @UseInterceptors(TenantInterceptor)
  async updateWarehouse(@Req() req: any, @Param('id') id: string, @Body() dto: any) {
    return this.inventoryService.updateWarehouse(req.tenantId || req.headers['x-tenant-id'], id, dto);
  }

  @Delete('warehouses/:id')
  @UseInterceptors(TenantInterceptor)
  async deleteWarehouse(@Req() req: any, @Param('id') id: string) {
    return this.inventoryService.deleteWarehouse(req.tenantId || req.headers['x-tenant-id'], id);
  }

  // --- کالاها و خدمات ---
  @Get('items')
  @UseInterceptors(TenantInterceptor)
  async getItems(@Req() req: any) {
    return this.inventoryService.getItems(req.tenantId || req.headers['x-tenant-id']);
  }

  @Post('items')
  @UseInterceptors(TenantInterceptor)
  async createItem(@Req() req: any, @Body() dto: any) {
    return this.inventoryService.createItem(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Put('items/:id')
  @UseInterceptors(TenantInterceptor)
  async updateItem(@Req() req: any, @Param('id') id: string, @Body() dto: any) {
    return this.inventoryService.updateItem(req.tenantId || req.headers['x-tenant-id'], id, dto);
  }

  @Delete('items/:id')
  @UseInterceptors(TenantInterceptor)
  async deleteItem(@Req() req: any, @Param('id') id: string) {
    return this.inventoryService.deleteItem(req.tenantId || req.headers['x-tenant-id'], id);
  }

  // --- حرکات انبار ---
  @Get('stock-moves')
  @UseInterceptors(TenantInterceptor)
  async getStockMoves(@Req() req: any, @Query('warehouseId') warehouseId?: string, @Query('itemId') itemId?: string) {
    return this.inventoryService.getStockMoves(req.tenantId || req.headers['x-tenant-id'], warehouseId, itemId);
  }

  @Post('stock-moves')
  @UseInterceptors(TenantInterceptor)
  async createStockMove(@Req() req: any, @Body() dto: any) {
    return this.inventoryService.createStockMove(req.tenantId || req.headers['x-tenant-id'], dto);
  }

  @Post('stock-moves/:id/post')
  @UseInterceptors(TenantInterceptor)
  async postStockMove(@Req() req: any, @Param('id') id: string) {
    return this.inventoryService.postStockMove(req.tenantId || req.headers['x-tenant-id'], id);
  }

  @Post('stock-moves/:id/cancel')
  @UseInterceptors(TenantInterceptor)
  async cancelStockMove(@Req() req: any, @Param('id') id: string) {
    return this.inventoryService.cancelStockMove(req.tenantId || req.headers['x-tenant-id'], id);
  }

  // --- گزارش موجودی ---
  @Get('stock-moves/balance')
  @UseInterceptors(TenantInterceptor)
  async getStockBalance(@Req() req: any, @Query('warehouseId') warehouseId?: string) {
    return this.inventoryService.getStockBalance(req.tenantId || req.headers['x-tenant-id'], warehouseId);
  }
}