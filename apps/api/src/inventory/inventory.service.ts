import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { eq, and, asc, sql, ilike } from 'drizzle-orm';
import { 
  warehouses, 
  items, 
  stockMoves, 
  itemCategories, 
  brands, 
  itemUnits 
} from '../db/schema';
import { DatabaseService } from '../db/database.service';

@Injectable()
export class InventoryService {
  constructor(private databaseService: DatabaseService) {}

  private get db() {
    return this.databaseService.db;
  }

  // --- انبارها ---
  async getWarehouses(tenantId: string) {
    return this.db.select().from(warehouses).where(eq(warehouses.tenantId, tenantId)).orderBy(asc(warehouses.code));
  }

  async createWarehouse(tenantId: string, dto: any) {
    const existing = await this.db.select().from(warehouses).where(and(eq(warehouses.tenantId, tenantId), eq(warehouses.code, dto.code))).limit(1);
    if (existing.length > 0) throw new BadRequestException('کد انبار تکراری است.');
    const [newWarehouse] = await this.db.insert(warehouses).values({
      tenantId, code: dto.code, name: dto.name, address: dto.address, isActive: dto.isActive !== false,
    }).returning();
    return newWarehouse;
  }

  async updateWarehouse(tenantId: string, id: string, dto: any) {
    const [updated] = await this.db.update(warehouses).set({
      name: dto.name, address: dto.address, isActive: dto.isActive, updatedAt: new Date(),
    }).where(and(eq(warehouses.id, id), eq(warehouses.tenantId, tenantId))).returning();
    if (!updated) throw new NotFoundException('انبار یافت نشد.');
    return updated;
  }

  async deleteWarehouse(tenantId: string, id: string) {
    const used = await this.db.select().from(stockMoves).where(eq(stockMoves.warehouseId, id)).limit(1);
    if (used.length > 0) throw new BadRequestException('این انبار در حرکات استفاده شده و قابل حذف نیست.');
    await this.db.delete(warehouses).where(and(eq(warehouses.id, id), eq(warehouses.tenantId, tenantId)));
    return { message: 'انبار حذف شد.' };
  }

  // --- کالاها و خدمات (با جستجوی حرفه‌ای و روابط) ---
  async getItems(tenantId: string, search?: string) {
    let query = this.db.query.items.findMany({
      where: eq(items.tenantId, tenantId),
      orderBy: [asc(items.code)],
      with: {
        category: true,
        brand: true,
        units: true,
      },
    });

    // اگر متن جستجو وجود داشت، فیلتر حرفه‌ای اعمال کن
    if (search && search.trim() !== '') {
      const searchTerms = search.trim().split(/\s+/);
      
      // ساخت شرط SQL خام برای جستجوی چند کلمه‌ای
      const searchConditions = searchTerms.map(term =>
        sql`(${items.name} ILIKE ${'%' + term + '%'} OR ${items.code} ILIKE ${'%' + term + '%'} OR ${items.barcode} ILIKE ${'%' + term + '%'})`
      );

      return this.db.query.items.findMany({
        where: and(
          eq(items.tenantId, tenantId),
          ...searchConditions
        ),
        orderBy: [asc(items.code)],
        with: {
          category: true,
          brand: true,
          units: true,
        },
      });
    }

    return query;
  }

  async createItem(tenantId: string, dto: any) {
    const existing = await this.db.select().from(items).where(and(eq(items.tenantId, tenantId), eq(items.code, dto.code))).limit(1);
    if (existing.length > 0) throw new BadRequestException('کد کالا تکراری است.');
    
    const [newItem] = await this.db.insert(items).values({
      tenantId, 
      code: dto.code, 
      name: dto.name, 
      type: dto.type,
      categoryId: dto.categoryId || null,
      brandId: dto.brandId || null,
      barcode: dto.barcode || null,
      minStock: dto.minStock || '0',
      maxStock: dto.maxStock || '0',
      description: dto.description || null,
      trackingType: dto.trackingType || 'NONE', 
      isActive: dto.isActive !== false,
    }).returning();
    return newItem;
  }

  async updateItem(tenantId: string, id: string, dto: any) {
    const [updated] = await this.db.update(items).set({
      name: dto.name, 
      categoryId: dto.categoryId,
      brandId: dto.brandId,
      barcode: dto.barcode,
      minStock: dto.minStock,
      maxStock: dto.maxStock,
      description: dto.description,
      trackingType: dto.trackingType, 
      isActive: dto.isActive, 
      updatedAt: new Date(),
    }).where(and(eq(items.id, id), eq(items.tenantId, tenantId))).returning();
    if (!updated) throw new NotFoundException('کالا یافت نشد.');
    return updated;
  }

  async deleteItem(tenantId: string, id: string) {
    const used = await this.db.select().from(stockMoves).where(eq(stockMoves.itemId, id)).limit(1);
    if (used.length > 0) throw new BadRequestException('این کالا در حرکات استفاده شده و قابل حذف نیست.');
    await this.db.delete(items).where(and(eq(items.id, id), eq(items.tenantId, tenantId)));
    return { message: 'کالا حذف شد.' };
  }

  // --- حرکات انبار ---
  async getStockMoves(tenantId: string, warehouseId?: string, itemId?: string) {
    const conditions = [eq(stockMoves.tenantId, tenantId)];
    if (warehouseId) conditions.push(eq(stockMoves.warehouseId, warehouseId));
    if (itemId) conditions.push(eq(stockMoves.itemId, itemId));
    return this.db.select().from(stockMoves).where(and(...conditions)).orderBy(asc(stockMoves.createdAt));
  }

  async createStockMove(tenantId: string, dto: any) {
    const warehouse = await this.db.select().from(warehouses).where(and(eq(warehouses.id, dto.warehouseId), eq(warehouses.tenantId, tenantId))).limit(1);
    if (warehouse.length === 0) throw new NotFoundException('انبار یافت نشد.');
    
    const item = await this.db.select().from(items).where(and(eq(items.id, dto.itemId), eq(items.tenantId, tenantId))).limit(1);
    if (item.length === 0) throw new NotFoundException('کالا یافت نشد.');
    
    if (item[0].type === 'SERVICE' && dto.moveType !== 'IN') {
      throw new BadRequestException('خدمات فقط می‌توانند ورود (IN) داشته باشند.');
    }
    
    const quantity = Number(dto.quantity);
    if (isNaN(quantity) || quantity <= 0) throw new BadRequestException('مقدار باید مثبت باشد.');
    
    const signedQuantity = dto.moveType === 'OUT' ? -quantity : quantity;
    
    const [newMove] = await this.db.insert(stockMoves).values({
      tenantId, warehouseId: dto.warehouseId, itemId: dto.itemId,
      moveType: dto.moveType, quantity: String(signedQuantity),
      reference: dto.reference, description: dto.description, status: 'DRAFT',
    }).returning();
    return newMove;
  }

  async postStockMove(tenantId: string, id: string) {
    const move = await this.db.select().from(stockMoves).where(and(eq(stockMoves.id, id), eq(stockMoves.tenantId, tenantId))).limit(1);
    if (move.length === 0) throw new NotFoundException('حرکت یافت نشد.');
    if (move[0].status !== 'DRAFT') throw new BadRequestException('فقط حرکات پیش‌نویس قابل ثبت هستند.');
    
    const [updated] = await this.db.update(stockMoves).set({
      status: 'DONE', updatedAt: new Date(),
    }).where(eq(stockMoves.id, id)).returning();
    return updated;
  }

  async cancelStockMove(tenantId: string, id: string) {
    const move = await this.db.select().from(stockMoves).where(and(eq(stockMoves.id, id), eq(stockMoves.tenantId, tenantId))).limit(1);
    if (move.length === 0) throw new NotFoundException('حرکت یافت نشد.');
    if (move[0].status === 'CANCELLED') throw new BadRequestException('این حرکت قبلاً لغو شده است.');
    
    const [updated] = await this.db.update(stockMoves).set({
      status: 'CANCELLED', updatedAt: new Date(),
    }).where(eq(stockMoves.id, id)).returning();
    return updated;
  }

  // --- گزارش موجودی ---
  async getStockBalance(tenantId: string, warehouseId?: string) {
    const conditions = [eq(stockMoves.tenantId, tenantId), eq(stockMoves.status, 'DONE')];
    if (warehouseId) conditions.push(eq(stockMoves.warehouseId, warehouseId));
    
    const moves = await this.db.select().from(stockMoves).where(and(...conditions));
    
    const balance: Record<string, { itemId: string; warehouseId: string; quantity: number }> = {};
    for (const m of moves) {
      const key = m.itemId + '|' + m.warehouseId;
      if (!balance[key]) balance[key] = { itemId: m.itemId, warehouseId: m.warehouseId, quantity: 0 };
      balance[key].quantity += Number(m.quantity);
    }
    return Object.values(balance);
  }
}