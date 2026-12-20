#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/03e86944382c5c4b4f646774ed1b4f2004f9c1c1c4c533861c4f51107593d5a1/contract';
import startContract from '../../snapshots/03e86944382c5c4b4f646774ed1b4f2004f9c1c1c4c533861c4f51107593d5a1/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/41d9153170818f2cecd755307df63dbcbbedda16fe7559b8b7807e9eb8f99512/contract';
import endContract from '../../snapshots/41d9153170818f2cecd755307df63dbcbbedda16fe7559b8b7807e9eb8f99512/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'property',
        column: col('isSetupComplete', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'property',
        column: col('pendingUnitCount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'property',
        column: col('pendingUnitType', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'property',
        constraint: 'property_pendingUnitType_check_cb3578eb',
        expression:
          "\"pendingUnitType\" IN ('ESTATE', 'COMPOUND', 'BUILDING', 'HOUSE', 'APARTMENT', 'HOSTEL', 'UNIT', 'SHOP', 'OFFICE', 'WAREHOUSE', 'LAND')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
