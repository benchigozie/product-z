#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/41d9153170818f2cecd755307df63dbcbbedda16fe7559b8b7807e9eb8f99512/contract';
import startContract from '../../snapshots/41d9153170818f2cecd755307df63dbcbbedda16fe7559b8b7807e9eb8f99512/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/6d9de71da0b475cedef8719a50e77d9e5cc39b924573ef2b578e8d3d3ec5a714/contract';
import endContract from '../../snapshots/6d9de71da0b475cedef8719a50e77d9e5cc39b924573ef2b578e8d3d3ec5a714/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'property',
        column: col('archivedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
