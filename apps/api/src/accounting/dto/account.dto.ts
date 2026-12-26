import { IsString, IsNotEmpty, IsOptional, IsEnum, IsUUID, ValidateIf } from 'class-validator';

export enum AccountLevel {
  GROUP = 'GROUP',
  GENERAL = 'GENERAL',
  SUBSIDIARY = 'SUBSIDIARY',
}

export enum AccountType {
  ASSET = 'ASSET',
  LIABILITY = 'LIABILITY',
  EQUITY = 'EQUITY',
  REVENUE = 'REVENUE',
  EXPENSE = 'EXPENSE',
}

export class CreateAccountDto {
  @IsString()
  @IsNotEmpty({ message: 'کد حساب الزامی است' })
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'نام حساب الزامی است' })
  name: string;

  @IsEnum(AccountType, { message: 'نوع حساب باید یکی از مقادیر معتبر باشد' })
  type: AccountType;

  @IsEnum(AccountLevel, { message: 'سطح حساب باید GROUP، GENERAL یا SUBSIDIARY باشد' })
  level: AccountLevel;

  @IsUUID(undefined, { message: 'شناسه حساب والد باید UUID معتبر باشد' })
  @ValidateIf((o) => o.level !== AccountLevel.GROUP)
  parentId?: string;
}

export class UpdateAccountDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsOptional()
  isActive?: boolean;
}