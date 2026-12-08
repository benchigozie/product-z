import { Controller, Get, Param, UseGuards } from '@nestjs/common';

import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
import {
  CurrentUser,
  type SessionUser,
} from '../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../prisma.service.js';

@Controller('properties')
@UseGuards(SessionAuthGuard)
export class PropertyRoleController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id/me')
  async getMyRole(
    @Param('id') propertyId: string,
    @CurrentUser() user: SessionUser,
  ) {
    const relationship = (await this.prisma.db.orm.public.UserPropertyRelationship
      .where({ userId: user.id, propertyId })
      .first()) as
      | {
          id: string;
          relationshipType: 'LANDLORD' | 'AGENT' | 'TENANT';
        }
      | null;

    if (!relationship) {
      return {
        role: null,
        verified: false,
        canPublish: false,
        idVerificationStatus: await this.getIdVerificationStatus(user.id),
      };
    }

    const verification = await this.prisma.db.orm.public.RelationshipVerification
      .where({ relationshipId: relationship.id, status: 'VERIFIED' })
      .first();

    const verified = verification !== null;

    return {
      role: relationship.relationshipType,
      verified,
      canPublish:
        relationship.relationshipType === 'AGENT' ||
        (verified && ['LANDLORD', 'TENANT'].includes(relationship.relationshipType)),
      idVerificationStatus: await this.getIdVerificationStatus(user.id),
    };
  }

  private async getIdVerificationStatus(userId: string): Promise<string> {
    const u = await this.prisma.db.orm.public.User
      .where({ id: userId })
      .first();
    return (u as { idVerificationStatus?: string } | null)?.idVerificationStatus ?? 'NOT_STARTED';
  }
}