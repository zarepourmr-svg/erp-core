import { Module, Global } from '@nestjs/common';
import { db } from './index';

const DB_PROVIDER = {
  provide: 'DB',
  useValue: db,
};

@Global()
@Module({
  providers: [DB_PROVIDER],
  exports: [DB_PROVIDER],
})
export class DatabaseModule {}