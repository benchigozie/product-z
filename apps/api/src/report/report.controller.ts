import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Query,
    UseGuards,
  } from '@nestjs/common';
  
  import { ReportService } from './report.service.js';
  import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
  import { RolesGuard } from '../auth/guards/roles.guard.js';
  import { Roles } from '../auth/decorators/roles.decorator.js';
  import {
    CurrentUser,
    type SessionUser,
  } from '../auth/decorators/current-user.decorator.js';
  import { CreateReportDto } from './dto/create-report.dto.js';
  import { ListReportsDto } from './dto/list-reports.dto.js';
  import { ResolveReportDto } from './dto/resolve-report.dto.js';
  import type { ReportRow } from './types/report-result.type.js';
  
  @Controller()
  export class ReportController {
    constructor(private readonly service: ReportService) {}
  
    // ---------- User routes ----------
  
    @Post('reports')
    @UseGuards(SessionAuthGuard)
    create(
      @CurrentUser() user: SessionUser,
      @Body() dto: CreateReportDto,
    ): Promise<ReportRow> {
      return this.service.create(user.id, dto);
    }
  
    // ---------- OPS routes ----------
  
    @Get('ops/reports')
    @UseGuards(SessionAuthGuard, RolesGuard)
    @Roles('OPS', 'ADMIN')
    list(@Query() dto: ListReportsDto): Promise<ReportRow[]> {
      return this.service.list(dto);
    }
  
    @Post('ops/reports/:id/resolve')
    @UseGuards(SessionAuthGuard, RolesGuard)
    @Roles('OPS', 'ADMIN')
    resolve(
      @CurrentUser() user: SessionUser,
      @Param('id') id: string,
      @Body() dto: ResolveReportDto,
    ): Promise<ReportRow> {
      return this.service.resolve(user.id, id, dto);
    }
  }