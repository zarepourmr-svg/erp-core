import { IsString, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsUUID } from 'class-validator';

// Enum نوع تفصیلی
export enum DetailType {
  PERSON_REAL = 'PERSON_REAL',      // شخص حقیقی
  PERSON_LEGAL = 'PERSON_LEGAL',     // شخص حقوقی
  PROJECT = 'PROJECT',               // پروژه
  COST_CENTER = 'COST_CENTER',       // مرکز هزینه
  OTHER = 'OTHER',                   // سایر
}

// DTO برای ساخت تفصیلی جدید
export class CreateDetailAccountDto {
  @IsString()
  @IsNotEmpty({ message: 'کد تفصیلی الزامی است' })
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'نام تفصیلی الزامی است' })
  name: string;

  @IsEnum(DetailType, { message: 'نوع تفصیلی باید یکی از مقادیر معتبر باشد' })
  type: DetailType;

  @IsString()
  @IsOptional()
  nationalCode?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// DTO برای ویرایش تفصیلی
export class UpdateDetailAccountDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  nationalCode?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// DTO برای اتصال تفصیلی به معین
export class MapDetailToAccountDto {
  @IsUUID()
  @IsNotEmpty({ message: 'شناسه حساب معین الزامی است' })
  accountId: string;

  @IsUUID()
  @IsNotEmpty({ message: 'شناسه حساب تفصیلی الزامی است' })
  detailAccountId: string;
}