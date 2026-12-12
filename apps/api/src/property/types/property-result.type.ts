import type { PrismaService } from '../../prisma.service.js';

export type PropertyResult = Awaited<
  ReturnType<
    PrismaService['db']['orm']['public']['Property']['first']
  >
>;

export type PropertyListResult = PropertyResult[];

export type OwnedPropertyResult = NonNullable<PropertyResult> & {
  unitCount: number;
  occupiedCount: number;
  availableCount: number;
  verificationStatus:
    | 'NOT_STARTED'
    | 'PENDING'
    | 'VERIFIED'
    | 'REJECTED'
    | 'REVOKED'
    | 'ABSENT';
  hasUnits: boolean;
};

export type OwnedPropertyListResult = OwnedPropertyResult[];