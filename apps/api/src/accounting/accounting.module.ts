import { Module } from '@nestjs/common';
import { AccountingController } from './accounting.controller';
import { JournalEntryController } from './journal-entry.controller';
import { DetailAccountController } from './detail-account.controller';
import { AccountingService } from './accounting.service';
import { DatabaseModule } from '../db/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [AccountingController, JournalEntryController, DetailAccountController],
  providers: [AccountingService],
  exports: [AccountingService],
})
export class AccountingModule {}