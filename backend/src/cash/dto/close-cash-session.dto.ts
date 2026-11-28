import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CloseCashSessionDto {
  @IsNotEmpty({ message: 'El conteo físico de efectivo (arqueo ciego) es obligatorio' })
  @IsNumber({}, { message: 'El monto contado debe ser un número' })
  @Min(0, { message: 'El monto contado no puede ser negativo' })
  finalCashCounted!: number;

  @IsOptional()
  @IsString({ message: 'Las observaciones del cierre deben ser texto' })
  notes?: string;
}
