import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Put,
    UseGuards,
    Query,
  } from '@nestjs/common';
  import { GetSlotsDto } from './dto/get-slots.dto.js';

  
  import { InspectionService } from './inspection.service.js';
  import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
  import {
    CurrentUser,
    type SessionUser,
  } from '../auth/decorators/current-user.decorator.js';
  import { SetAvailabilityDto } from './dto/set-availability.dto.js';
  import { BookInspectionDto } from './dto/book-inspection.dto.js';
  import { CompleteInspectionDto } from './dto/complete-inspection.dto.js';
  import { CancelInspectionDto } from './dto/cancel-inspection.dto.js';
  import type { InspectionDetail } from './types/inspection-result.type.js';
  
  @Controller('inspections')
  export class InspectionController {
    constructor(private readonly service: InspectionService) {}
  
    // Public read of an agent's availability
    @Get('agents/:agentId/availability')
    getAvailability(@Param('agentId') agentId: string) {
      return this.service.getAvailability(agentId);
    }
  
    @Put('agents/me/availability')
    @UseGuards(SessionAuthGuard)
    setAvailability(
      @CurrentUser() user: SessionUser,
      @Body() dto: SetAvailabilityDto,
    ) {
      return this.service.setAvailability(user.id, dto);
    }
  
    @Post()
    @UseGuards(SessionAuthGuard)
    book(
      @CurrentUser() user: SessionUser,
      @Body() dto: BookInspectionDto,
    ): Promise<InspectionDetail> {
      return this.service.book(user.id, dto);
    }
  
    @Get(':id')
    @UseGuards(SessionAuthGuard)
    getById(@Param('id') id: string): Promise<InspectionDetail> {
      return this.service.getById(id);
    }
  
    @Post(':id/start')
    @UseGuards(SessionAuthGuard)
    start(
      @CurrentUser() user: SessionUser,
      @Param('id') id: string,
    ): Promise<InspectionDetail> {
      return this.service.start(user.id, id);
    }
  
    @Post(':id/complete')
    @UseGuards(SessionAuthGuard)
    complete(
      @CurrentUser() user: SessionUser,
      @Param('id') id: string,
      @Body() dto: CompleteInspectionDto,
    ): Promise<InspectionDetail> {
      return this.service.complete(user.id, id, dto);
    }
  
    @Post(':id/cancel')
    @UseGuards(SessionAuthGuard)
    cancel(
      @CurrentUser() user: SessionUser,
      @Param('id') id: string,
      @Body() dto: CancelInspectionDto,
    ): Promise<InspectionDetail> {
      return this.service.cancel(user.id, id, dto);
    }

    

@Get('agents/:agentId/slots')
getSlots(
  @Param('agentId') agentId: string,
  @Query() dto: GetSlotsDto,
) {
  return this.service.getSlots(agentId, {
    days: dto.days ?? 14,
    slotMinutes: dto.slotMinutes ?? 60,
  });
}
  }