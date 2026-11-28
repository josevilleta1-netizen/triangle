import { IsNotEmpty, IsString, IsOptional, IsNumber, Min } from 'class-validator';

export class CreateCustomerDto {
  @IsNotEmpty({ message: 'El número de documento es obligatorio' })
  @IsString({ message: 'El documento debe ser una cadena' })
  documentNumber!: string;

  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @IsString({ message: 'El nombre debe ser una cadena' })
  fullName!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsNumber({}, { message: 'El cupo de crédito debe ser numérico' })
  @Min(0, { message: 'El cupo de crédito no puede ser negativo' })
  creditLimit?: number = 0;
}
