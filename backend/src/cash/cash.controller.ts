import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CashService } from './cash.service';
import { OpenCashSessionDto } from './dto/open-cash-session.dto';
import { CloseCashSessionDto } from './dto/close-cash-session.dto';
import { CreateCashMovementDto } from './dto/create-cash-movement.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('cash')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CashController {
  constructor(private readonly cashService: CashService) {}

  @Get('registers')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async getRegisters() {
    return this.cashService.getCashRegisters();
  }

  @Get('active-session')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async getActiveSession(@CurrentUser('id') userId: string) {
    return this.cashService.getActiveSession(userId);
  }

  @Post('open')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async openSession(
    @Body() dto: OpenCashSessionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.cashService.openSession(dto, userId);
  }

  @Post('movements')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async createMovement(
    @Body() dto: CreateCashMovementDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.cashService.createCashMovement(dto, userId);
  }

  @Post('sessions/:id/close')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async closeSession(
    @Param('id') sessionId: string,
    @Body() dto: CloseCashSessionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.cashService.closeSession(sessionId, dto, userId);
  }

  @Get('sessions/history')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async getSessionHistory(@Query('limit') limit?: string) {
    return this.cashService.getSessionHistory(limit ? parseInt(limit, 10) : 15);
  }

  @Get('sessions/:id')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async getSessionDetails(@Param('id') sessionId: string) {
    return this.cashService.getSessionDetails(sessionId);
  }
}
