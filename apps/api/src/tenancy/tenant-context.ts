import { AsyncLocalStorage } from 'async_hooks';

export interface TenantStore {
  tenantId: string;
  userId?: string;
}

export const tenantLocalStorage = new AsyncLocalStorage<TenantStore>();

export function readTenantStore(): TenantStore | undefined {
  return tenantLocalStorage.getStore();
}

export class TenantContext {
  static run(store: TenantStore, callback: () => void): void {
    tenantLocalStorage.run(store, callback);
  }

  static current(): TenantStore | undefined {
    return tenantLocalStorage.getStore();
  }

  static getCurrentTenantId(): string | undefined {
    return tenantLocalStorage.getStore()?.tenantId;
  }

  static requireTenantId(): string {
    const store = tenantLocalStorage.getStore();
    if (!store?.tenantId) {
      throw new Error('TenantContext: tenantId is required but not found');
    }
    return store.tenantId;
  }
}