import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class OpenCashSessionDto {
  @IsNotEmpty({ message: 'La caja registradora es obligatoria' })
  @IsString({ message: 'El ID de la caja registradora debe ser texto' })
  cashRegisterId!: string;

  @IsNotEmpty({ message: 'El monto inicial en efectivo es obligatorio' })
  @IsNumber({}, { message: 'El monto inicial debe ser un número' })
  @Min(0, { message: 'El monto inicial no puede ser negativo' })
  initialCashAmount!: number;

  @IsOptional()
  @IsString({ message: 'Las notas deben ser texto' })
  notes?: string;
}
