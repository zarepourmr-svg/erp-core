import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TenantContext } from './tenant-context';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const tenantId = req.header('x-tenant-id');
    
    if (!tenantId) {
      return res.status(400).json({ error: 'x-tenant-id header is required' });
    }

    // ایجاد TenantStore object و پاس دادن به run
    TenantContext.run({ tenantId }, () => {
      next();
    });
  }
}