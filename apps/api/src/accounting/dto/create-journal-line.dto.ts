import { IsString, IsUUID, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateJournalLineDto {
  @IsUUID()
  accountId: string; // شناسه حساب معین/تفصیلی

  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  debit: number; // مبلغ بدهکار

  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  credit: number; // مبلغ بستانکار

  @IsString()
  @IsOptional()
  description?: string; // توضیحات سطر (اختیاری)
}