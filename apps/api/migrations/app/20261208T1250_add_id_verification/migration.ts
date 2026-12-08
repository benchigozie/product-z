#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c22f487aa4c2717c0af446ebb11846e767e956ae4a02e0c1cea7563f8af20a2f/contract';
import startContract from '../../snapshots/c22f487aa4c2717c0af446ebb11846e767e956ae4a02e0c1cea7563f8af20a2f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ea14a38f3b66c4d9f42a7cb0b1f07112a826ea79a38fbd64b5e185f53302c048/contract';
import endContract from '../../snapshots/ea14a38f3b66c4d9f42a7cb0b1f07112a826ea79a38fbd64b5e185f53302c048/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('idVerificationNotes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('idVerificationStatus', 'text', {
          notNull: true,
          default: lit('NOT_STARTED'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('idVerifiedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'user',
        constraint: 'user_idVerificationStatus_check_3dab1b57',
        expression:
          "\"idVerificationStatus\" IN ('NOT_STARTED', 'PENDING', 'VERIFIED', 'REJECTED')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
