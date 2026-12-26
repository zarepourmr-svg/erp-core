import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { TenantContext, TenantStore } from './tenant-context';

interface HeaderRequest {
  header(name: string): string | undefined;
}

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<HeaderRequest>();
    const tenantId = request.header('x-tenant-id');
    
    if (!tenantId) {
      return next.handle();
    }

    const store: TenantStore = {
      tenantId,
      userId: request.header('x-user-id'),
    };

    return new Observable((subscriber) => {
      TenantContext.run(store, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}