#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/03e86944382c5c4b4f646774ed1b4f2004f9c1c1c4c533861c4f51107593d5a1/contract';
import endContract from '../../snapshots/03e86944382c5c4b4f646774ed1b4f2004f9c1c1c4c533861c4f51107593d5a1/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ea14a38f3b66c4d9f42a7cb0b1f07112a826ea79a38fbd64b5e185f53302c048/contract';
import startContract from '../../snapshots/ea14a38f3b66c4d9f42a7cb0b1f07112a826ea79a38fbd64b5e185f53302c048/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'userPropertyRelationship',
        constraint: 'userPropertyRelationship_endedAtPrecision_check_50e083ac',
      }),
      this.dropColumn({ schema: 'public', table: 'userPropertyRelationship', column: 'endedAt' }),
      this.dropColumn({
        schema: 'public',
        table: 'userPropertyRelationship',
        column: 'endedAtPrecision',
      }),
      this.addColumn({
        schema: 'public',
        table: 'userPropertyRelationship',
        column: col('endsAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'userPropertyRelationship',
        column: col('endsAtPrecision', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'userPropertyRelationship',
        constraint: 'userPropertyRelationship_endsAtPrecision_check_fbd4f7ed',
        expression: "\"endsAtPrecision\" IN ('DAY', 'MONTH', 'YEAR', 'INFERRED')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
