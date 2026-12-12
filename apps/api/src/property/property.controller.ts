import {
    Body, Controller, Get, Param, Post, UseGuards,
  } from '@nestjs/common';
  
  import { PropertyService } from './property.service.js';
  import { CreatePropertyDto } from './dto/create-property.dto.js';
  import { SessionAuthGuard } from '../auth/guards/session-auth.guard.js';
  import {
    CurrentUser,
    type SessionUser,
  } from '../auth/decorators/current-user.decorator.js';
  import type {
    OwnedPropertyListResult,
    PropertyListResult,
    PropertyResult,
  } from './types/property-result.type.js';
  
  @Controller('properties')
  export class PropertyController {
    constructor(
      private readonly propertyService: PropertyService,
    ) {}
  
    @Get()
    async findAll() {
      return this.propertyService.findAll();
    }
  
    @Post()
    @UseGuards(SessionAuthGuard)
    async create(
      @CurrentUser() user: SessionUser,
      @Body() body: CreatePropertyDto,
    ): Promise<PropertyResult> {
      return this.propertyService.createForLandlord(user.id, body);
    }
  
    @Get('mine')
    @UseGuards(SessionAuthGuard)
    async listMine(
      @CurrentUser() user: SessionUser,
    ): Promise<OwnedPropertyListResult> {
      return this.propertyService.listMine(user.id);
    }
  
    @Get('place/:placeId')
    async findByPlaceId(
      @Param('placeId') placeId: string,
    ): Promise<PropertyListResult> {
      return this.propertyService.findByPlaceId(placeId);
    }
  
    @Get(':id')
    async findById(@Param('id') id: string): Promise<PropertyResult> {
      return this.propertyService.findById(id);
    }
  }