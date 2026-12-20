#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/6d9de71da0b475cedef8719a50e77d9e5cc39b924573ef2b578e8d3d3ec5a714/contract';
import startContract from '../../snapshots/6d9de71da0b475cedef8719a50e77d9e5cc39b924573ef2b578e8d3d3ec5a714/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ddcb875795caa7f44968a073e953591ee64d1914b7cb3c1176c5d694e5a2f84e/contract';
import endContract from '../../snapshots/ddcb875795caa7f44968a073e953591ee64d1914b7cb3c1176c5d694e5a2f84e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'property',
        constraint: 'property_pendingUnitType_check_cb3578eb',
      }),
      this.dropColumn({ schema: 'public', table: 'property', column: 'pendingUnitCount' }),
      this.dropColumn({ schema: 'public', table: 'property', column: 'pendingUnitType' }),
      this.addColumn({
        schema: 'public',
        table: 'property',
        column: col('pendingUnitSpecs', 'json', { codecRef: { codecId: 'pg/json@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
