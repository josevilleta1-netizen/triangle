import { IsNotEmpty, IsString, IsEmail, IsIn, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';

export class CreateUserDto {
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  @IsEmail({}, { message: 'El formato de correo no es válido' })
  email!: string;

  @IsNotEmpty({ message: 'El nombre de usuario es obligatorio' })
  @IsString({ message: 'El usuario debe ser una cadena de texto' })
  @MinLength(3, { message: 'El usuario debe tener al menos 3 caracteres' })
  @MaxLength(30, { message: 'El usuario no puede superar 30 caracteres' })
  username!: string;

  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  fullName!: string;

  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password!: string;

  @IsNotEmpty({ message: 'El rol es obligatorio' })
  @IsIn(['ADMINISTRADOR', 'CAJERO', 'ALMACENISTA'], {
    message: 'El rol debe ser ADMINISTRADOR, CAJERO o ALMACENISTA',
  })
  roleId!: 'ADMINISTRADOR' | 'CAJERO' | 'ALMACENISTA';

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}$/, { message: 'El PIN de terminal debe contener exactamente 4 dígitos numéricos' })
  posPin?: string;
}
