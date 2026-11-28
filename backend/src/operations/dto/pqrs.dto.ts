import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateCustomerRequestDto {
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  @IsString()
  customerName!: string;

  @IsNotEmpty({ message: 'El contacto del cliente es obligatorio' })
  @IsString()
  customerContact!: string;

  @IsNotEmpty({ message: 'El tipo de solicitud es obligatorio' })
  @IsIn(['PETICION', 'QUEJA', 'RECLAMO', 'SUGERENCIA'], {
    message: 'El tipo debe ser PETICION, QUEJA, RECLAMO o SUGERENCIA',
  })
  requestType!: 'PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA';

  @IsNotEmpty({ message: 'La descripción del caso es obligatoria' })
  @IsString()
  description!: string;
}

export class ResolveCustomerRequestDto {
  @IsNotEmpty({ message: 'El nuevo estado es obligatorio' })
  @IsIn(['RECIBIDA', 'EN_GESTION', 'RESUELTA', 'CERRADA'], {
    message: 'Estado no válido',
  })
  status!: 'RECIBIDA' | 'EN_GESTION' | 'RESUELTA' | 'CERRADA';

  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}
