import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ReportService } from '../report.service.js';

describe('ReportService', () => {
  let service: ReportService;
  let repo: any;
  let prisma: any;

  beforeEach(() => {
    repo = {
      create: vi.fn(),
      findById: vi.fn(),
      list: vi.fn(),
      resolve: vi.fn(),
    };
    prisma = {
      db: {
        orm: {
          public: {
            Listing: { where: vi.fn().mockReturnThis(), first: vi.fn() },
            Property: { where: vi.fn().mockReturnThis(), first: vi.fn() },
            User: { where: vi.fn().mockReturnThis(), first: vi.fn() },
            Report: {
              where: vi.fn().mockReturnThis(),
              first: vi.fn(),
            },
          },
        },
      },
    };
    service = new ReportService(repo, prisma);
  });

  it('create rejects when target does not exist', async () => {
    prisma.db.orm.public.Listing.first.mockResolvedValue(null);

    await expect(
      service.create('u1', {
        targetType: 'LISTING',
        targetId: 'l_missing',
        reason: 'SPAM',
      }),
    ).rejects.toThrow(/not found/);
  });

  it('create rejects duplicate open report', async () => {
    prisma.db.orm.public.Listing.first.mockResolvedValue({ id: 'l1' });
    prisma.db.orm.public.Report.first.mockResolvedValue({ id: 'r_existing' });

    await expect(
      service.create('u1', {
        targetType: 'LISTING',
        targetId: 'l1',
        reason: 'SPAM',
      }),
    ).rejects.toThrow(/already have an open report/);
  });

  it('resolve rejects when already resolved', async () => {
    repo.findById.mockResolvedValue({
      id: 'r1',
      status: 'RESOLVED',
    });

    await expect(
      service.resolve('ops1', 'r1', { outcome: 'DISMISSED' }),
    ).rejects.toThrow(/Cannot resolve from status/);
  });

  it('resolve transitions OPEN → RESOLVED', async () => {
    repo.findById.mockResolvedValue({ id: 'r1', status: 'OPEN' });
    repo.resolve.mockResolvedValue({ id: 'r1', status: 'RESOLVED' });

    const result = await service.resolve('ops1', 'r1', {
      outcome: 'RESOLVED',
      notes: 'actioned',
    });

    expect(result.status).toBe('RESOLVED');
    expect(repo.resolve).toHaveBeenCalledOnce();
  });
});