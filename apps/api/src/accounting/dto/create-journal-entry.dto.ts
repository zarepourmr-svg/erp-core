import { IsString, IsUUID, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateJournalLineDto } from './create-journal-line.dto';

export class CreateJournalEntryDto {
  @IsUUID()
  tenantId: string; // شناسه شرکت/شعبه (Multi-tenancy)

  @IsString()
  reference: string; // شماره ارجاع یا شماره سند

  @IsString()
  @IsOptional()
  description?: string; // توضیحات کلی سند

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateJournalLineDto)
  lines: CreateJournalLineDto[]; // آرایه‌ای از سطوح سند (حداقل ۲ سطر)
}