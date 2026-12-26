import { Controller, Get } from '@nestjs/common';
import { TenantContext } from './tenant-context';

@Controller('tenant')
export class TenantController {
  @Get('current')
  current(): { tenantId: string; userId?: string } {
    const store = TenantContext.current();
    return {
      tenantId: TenantContext.requireTenantId(),
      userId: store?.userId,
    };
  }
}