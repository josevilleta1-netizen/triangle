import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PurchaseDetailItemDto {
  @IsNotEmpty({ message: 'El producto es obligatorio' })
  @IsString()
  productId!: string;

  @IsOptional()
  @IsString()
  batchNumber?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha de vencimiento debe tener formato ISO YYYY-MM-DD' })
  expirationDate?: string;

  @IsNotEmpty({ message: 'La cantidad es obligatoria' })
  @IsNumber({}, { message: 'La cantidad debe ser numérica' })
  @Min(0.001, { message: 'La cantidad debe ser mayor a 0' })
  quantity!: number;

  @IsNotEmpty({ message: 'El costo unitario es obligatorio' })
  @IsNumber({}, { message: 'El costo unitario debe ser numérico' })
  @Min(0, { message: 'El costo unitario no puede ser negativo' })
  unitCost!: number;
}

export class CreatePurchaseDto {
  @IsNotEmpty({ message: 'El proveedor es obligatorio' })
  @IsString()
  supplierId!: string;

  @IsNotEmpty({ message: 'El número de factura del proveedor es obligatorio' })
  @IsString()
  supplierInvoiceNumber!: string;

  @IsArray({ message: 'Los items de la compra deben ser una lista' })
  @ValidateNested({ each: true })
  @Type(() => PurchaseDetailItemDto)
  items!: PurchaseDetailItemDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateSupplierDto {
  @IsNotEmpty({ message: 'El NIT o documento es obligatorio' })
  @IsString()
  nitOrId!: string;

  @IsNotEmpty({ message: 'La razón social o nombre es obligatorio' })
  @IsString()
  companyName!: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  visitDays?: string;

  @IsOptional()
  @IsNumber()
  paymentTermsDays?: number = 0;
}
