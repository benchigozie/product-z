import {
    Body, Controller, Get, Param, Post, UseGuards, Delete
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
    ) { }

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

    @Post(':id/setup')
    @UseGuards(SessionAuthGuard)
    async resumeSetup(
        @CurrentUser() user: SessionUser,
        @Param('id') id: string,
        @Body() body: CreatePropertyDto,
    ): Promise<PropertyResult> {
        return this.propertyService.resumeSetup(user.id, id, body);
    }

    @Delete(':id')
    @UseGuards(SessionAuthGuard)
    async deleteIncomplete(
        @CurrentUser() user: SessionUser,
        @Param('id') id: string,
    ) {
        return this.propertyService.deleteIncompleteProperty(user.id, id);
    }

    @Post(':id/archive')
    @UseGuards(SessionAuthGuard)
    async archive(
        @CurrentUser() user: SessionUser,
        @Param('id') id: string,
    ) {
        return this.propertyService.archiveProperty(user.id, id);
    }


    @Get(':id/children')
    @UseGuards(SessionAuthGuard)
    async listChildren(
        @CurrentUser() user: SessionUser,
        @Param('id') id: string,
    ) {
        return this.propertyService.listChildren(user.id, id);
    }
    @Get(':id')
    async findById(@Param('id') id: string): Promise<PropertyResult> {
        return this.propertyService.findById(id);
    }
}