import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateCashMovementDto {
  @IsNotEmpty({ message: 'El tipo de movimiento es obligatorio' })
  @IsIn(
    ['INGRESO_MANUAL', 'EGRESO_MANUAL', 'PAGO_SERVICIO', 'RETIRO_SEGURIDAD'],
    { message: 'Tipo de movimiento de caja no válido' },
  )
  movementType!: 'INGRESO_MANUAL' | 'EGRESO_MANUAL' | 'PAGO_SERVICIO' | 'RETIRO_SEGURIDAD';

  @IsNotEmpty({ message: 'El monto es obligatorio' })
  @IsNumber({}, { message: 'El monto debe ser un número' })
  @Min(0.01, { message: 'El monto debe ser mayor a cero' })
  amount!: number;

  @IsNotEmpty({ message: 'El motivo del movimiento es obligatorio' })
  @IsString({ message: 'El motivo debe ser texto' })
  reason!: string;

  @IsOptional()
  @IsString({ message: 'El ID de la sesión de caja es opcional' })
  cashSessionId?: string;
}
