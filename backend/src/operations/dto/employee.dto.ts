import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsNotEmpty({ message: 'El número de documento es obligatorio' })
  @IsString()
  documentNumber!: string;

  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @IsString()
  fullName!: string;

  @IsNotEmpty({ message: 'El cargo es obligatorio' })
  @IsString()
  position!: string;

  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @IsString()
  phone!: string;

  @IsNotEmpty({ message: 'La fecha de contratación es obligatoria' })
  @IsDateString({}, { message: 'La fecha de contratación debe tener formato ISO YYYY-MM-DD' })
  hireDate!: string;

  @IsOptional()
  @IsString()
  emergencyContact?: string;
}
