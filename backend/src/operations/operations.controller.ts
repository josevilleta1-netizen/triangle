import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OperationsService } from './operations.service';
import { CreatePurchaseDto, CreateSupplierDto } from './dto/purchase.dto';
import { CreateEmployeeDto } from './dto/employee.dto';
import { CreateCustomerRequestDto, ResolveCustomerRequestDto } from './dto/pqrs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('operations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  // 1. Reportes Financieros
  @Get('reports/financial')
  @Roles('ADMINISTRADOR')
  async getReports() {
    return this.operationsService.getFinancialReports();
  }

  // 2. Proveedores
  @Get('suppliers')
  @Roles('ADMINISTRADOR', 'ALMACENISTA')
  async getSuppliers() {
    return this.operationsService.getSuppliers();
  }

  @Post('suppliers')
  @Roles('ADMINISTRADOR', 'ALMACENISTA')
  async createSupplier(@Body() dto: CreateSupplierDto) {
    return this.operationsService.createSupplier(dto);
  }

  @Patch('suppliers/:id')
  @Roles('ADMINISTRADOR', 'ALMACENISTA')
  async updateSupplier(@Param('id') id: string, @Body() dto: Partial<CreateSupplierDto>) {
    return this.operationsService.updateSupplier(id, dto);
  }

  // 3. Compras
  @Get('purchases')
  @Roles('ADMINISTRADOR', 'ALMACENISTA')
  async getPurchases(@Query('limit') limit?: string) {
    return this.operationsService.getPurchases(limit ? parseInt(limit, 10) : 15);
  }

  @Post('purchases')
  @Roles('ADMINISTRADOR', 'ALMACENISTA')
  async createPurchase(
    @Body() dto: CreatePurchaseDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.operationsService.createPurchase(dto, userId);
  }

  // 4. Personal
  @Get('employees')
  @Roles('ADMINISTRADOR')
  async getEmployees() {
    return this.operationsService.getEmployees();
  }

  @Post('employees')
  @Roles('ADMINISTRADOR')
  async createEmployee(@Body() dto: CreateEmployeeDto) {
    return this.operationsService.createEmployee(dto);
  }

  @Patch('employees/:id')
  @Roles('ADMINISTRADOR')
  async updateEmployee(@Param('id') id: string, @Body() dto: Partial<CreateEmployeeDto>) {
    return this.operationsService.updateEmployee(id, dto);
  }

  // 5. PQRS
  @Get('pqrs')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async getCustomerRequests() {
    return this.operationsService.getCustomerRequests();
  }

  @Post('pqrs')
  @Roles('ADMINISTRADOR', 'CAJERO')
  async createCustomerRequest(
    @Body() dto: CreateCustomerRequestDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.operationsService.createCustomerRequest(dto, userId);
  }

  @Patch('pqrs/:id')
  @Roles('ADMINISTRADOR')
  async resolveCustomerRequest(
    @Param('id') id: string,
    @Body() dto: ResolveCustomerRequestDto,
  ) {
    return this.operationsService.resolveCustomerRequest(id, dto);
  }
}
