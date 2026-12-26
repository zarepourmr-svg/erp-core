const fs = require('fs');

const code = `import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { eq, and, asc } from 'drizzle-orm';
import { accounts, journalEntries, journalLines, detailAccounts, accountDetailMapping } from '../db/schema';
import type { Database } from '../db/database.service';

@Injectable()
export class AccountingService {
  constructor(@Inject('DB') private db: Database) {}

  async getAccounts(tenantId: string) {
    return this.db.query.accounts.findMany({
      where: eq(accounts.tenantId, tenantId),
      orderBy: [asc(accounts.code)],
    });
  }

  async getAccountsTree(tenantId: string) {
    const all = await this.db.query.accounts.findMany({ where: eq(accounts.tenantId, tenantId), orderBy: [asc(accounts.code)] });
    return all.filter(a => a.level === 'GROUP').map(g => ({
      ...g,
      children: all.filter(a => a.level === 'GENERAL' && a.parentId === g.id).map(gen => ({
        ...gen,
        children: all.filter(a => a.level === 'SUBSIDIARY' && a.parentId === gen.id),
      })),
    }));
  }

  async createAccount(tenantId: string, dto: any) {
    const existing = await this.db.query.accounts.findFirst({ where: and(eq(accounts.tenantId, tenantId), eq(accounts.code, dto.code)) });
    if (existing) throw new BadRequestException('کد حساب تکراری است.');
    const [newAcc] = await this.db.insert(accounts).values({
      tenantId, code: dto.code, name: dto.name, type: dto.type, level: dto.level,
      parentId: dto.parentId || null, currencyCode: 'IRR',
    }).returning();
    return newAcc;
  }

  async updateAccount(tenantId: string, id: string, dto: any) {
    const [updated] = await this.db.update(accounts).set({ name: dto.name || undefined, updatedAt: new Date() })
      .where(and(eq(accounts.id, id), eq(accounts.tenantId, tenantId))).returning();
    if (!updated) throw new NotFoundException('حساب یافت نشد.');
    return updated;
  }

  async deleteAccount(tenantId: string, id: string) {
    const used = await this.db.query.journalLines.findFirst({ where: eq(journalLines.accountId, id) });
    if (used) throw new BadRequestException('این حساب در اسناد استفاده شده.');
    const hasChild = await this.db.query.accounts.findFirst({ where: eq(accounts.parentId, id) });
    if (hasChild) throw new BadRequestException('این حساب دارای زیرمجموعه است.');
    await this.db.delete(accounts).where(and(eq(accounts.id, id), eq(accounts.tenantId, tenantId)));
    return { message: 'حساب حذف شد.' };
  }

  async createJournalEntry(tenantId: string, data: any) {
    const totalDebit = data.lines.reduce((sum: number, l: any) => sum + Number(l.debit || 0), 0);
    const totalCredit = data.lines.reduce((sum: number, l: any) => sum + Number(l.credit || 0), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.0001) throw new BadRequestException('سند نامتراز است.');
    const [entry] = await this.db.insert(journalEntries).values({
      tenantId, reference: data.reference, description: data.description, status: 'DRAFT',
    }).returning();
    const linesToInsert = data.lines.map((l: any) => ({
      tenantId, journalEntryId: entry.id, accountId: l.accountId,
      detailAccountId: l.detailAccountId || null,
      debit: String(l.debit), credit: String(l.credit), description: l.description,
    }));
    await this.db.insert(journalLines).values(linesToInsert);
    return this.getJournalEntryById(tenantId, entry.id);
  }

  async getJournalEntryById(tenantId: string, id: string) {
    const entry = await this.db.query.journalEntries.findFirst({
      where: eq(journalEntries.id, id),
      with: { lines: true },
    });
    if (!entry || entry.tenantId !== tenantId) throw new NotFoundException('سند یافت نشد.');
    return entry;
  }

  async postJournalEntry(tenantId: string, id: string) {
    await this.db.update(journalEntries).set({ status: 'POSTED', postedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(journalEntries.id, id), eq(journalEntries.tenantId, tenantId)));
    return this.getJournalEntryById(tenantId, id);
  }

  async getDetailAccounts(tenantId: string) {
    return this.db.query.detailAccounts.findMany({ where: eq(detailAccounts.tenantId, tenantId), orderBy: [asc(detailAccounts.code)] });
  }

  async createDetailAccount(tenantId: string, dto: any) {
    const existing = await this.db.query.detailAccounts.findFirst({ where: and(eq(detailAccounts.tenantId, tenantId), eq(detailAccounts.code, dto.code)) });
    if (existing) throw new BadRequestException('کد تفصیلی تکراری است.');
    const [newDetail] = await this.db.insert(detailAccounts).values({
      tenantId, code: dto.code, name: dto.name, type: dto.type,
      nationalCode: dto.nationalCode, phone: dto.phone, address: dto.address, isActive: dto.isActive !== false,
    }).returning();
    return newDetail;
  }

  async updateDetailAccount(tenantId: string, id: string, dto: any) {
    const [updated] = await this.db.update(detailAccounts).set({
      name: dto.name || undefined, nationalCode: dto.nationalCode, phone: dto.phone,
      address: dto.address, isActive: dto.isActive, updatedAt: new Date(),
    }).where(and(eq(detailAccounts.id, id), eq(detailAccounts.tenantId, tenantId))).returning();
    if (!updated) throw new NotFoundException('تفصیلی یافت نشد.');
    return updated;
  }

  async deleteDetailAccount(tenantId: string, id: string) {
    await this.db.delete(accountDetailMapping).where(eq(accountDetailMapping.detailAccountId, id));
    await this.db.delete(detailAccounts).where(and(eq(detailAccounts.id, id), eq(detailAccounts.tenantId, tenantId)));
    return { message: 'تفصیلی حذف شد.' };
  }

  async mapDetailToAccount(tenantId: string, dto: any) {
    const existing = await this.db.query.accountDetailMapping.findFirst({
      where: and(eq(accountDetailMapping.accountId, dto.accountId), eq(accountDetailMapping.detailAccountId, dto.detailAccountId)),
    });
    if (existing) throw new BadRequestException('این اتصال قبلاً ثبت شده است.');
    const [mapping] = await this.db.insert(accountDetailMapping).values({
      tenantId, accountId: dto.accountId, detailAccountId: dto.detailAccountId,
    }).returning();
    return mapping;
  }

  async getDetailsByAccount(tenantId: string, accountId: string) {
    const mappings = await this.db.query.accountDetailMapping.findMany({
      where: and(eq(accountDetailMapping.accountId, accountId), eq(accountDetailMapping.tenantId, tenantId), eq(accountDetailMapping.isActive, true)),
    });
    const details = [];
    for (const m of mappings) {
      const d = await this.db.query.detailAccounts.findFirst({ where: eq(detailAccounts.id, m.detailAccountId) });
      if (d) details.push(d);
    }
    return details;
  }

  async unmapDetailFromAccount(tenantId: string, accountId: string, detailAccountId: string) {
    await this.db.delete(accountDetailMapping).where(
      and(eq(accountDetailMapping.accountId, accountId), eq(accountDetailMapping.detailAccountId, detailAccountId), eq(accountDetailMapping.tenantId, tenantId))
    );
    return { message: 'اتصال قطع شد.' };
  }
}
`;

fs.writeFileSync('D:\\erp-core\\apps\\api\\src\\accounting\\accounting.service.ts', code, 'utf8');
console.log('✅ فایل accounting.service.ts با موفقیت ساخته شد!');