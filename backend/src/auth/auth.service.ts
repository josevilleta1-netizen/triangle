import { Injectable, UnauthorizedException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { UnlockPinDto } from './dto/unlock-pin.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const { usernameOrEmail, password } = loginDto;

    const user = await this.prisma.users.findFirst({
      where: {
        OR: [
          { email: usernameOrEmail.toLowerCase() },
          { username: usernameOrEmail.toLowerCase() },
        ],
      },
      include: {
        roles: {
          include: {
            role_permissions: {
              include: {
                permissions: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.is_active) {
      throw new ForbiddenException('La cuenta de usuario está desactivada');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const permissions = user.roles.role_permissions.map((rp) => rp.permissions.id);

    const payload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role_id,
      fullName: user.full_name,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.full_name,
        role: user.role_id,
        roleName: user.roles.name,
        permissions,
        hasPinConfigured: Boolean(user.pos_pin_hash),
      },
    };
  }

  async unlockWithPin(userId: string, unlockPinDto: UnlockPinDto) {
    const { pin } = unlockPinDto;

    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        roles: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!user.is_active) {
      throw new ForbiddenException('La cuenta de usuario está desactivada');
    }

    if (!user.pos_pin_hash) {
      throw new ForbiddenException('El usuario no tiene un PIN de terminal configurado');
    }

    const isPinValid = await bcrypt.compare(pin, user.pos_pin_hash);
    if (!isPinValid) {
      throw new UnauthorizedException('PIN incorrecto');
    }

    return {
      unlocked: true,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role_id,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role_permissions: {
              include: {
                permissions: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const permissions = user.roles.role_permissions.map((rp) => rp.permissions.id);

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.full_name,
      role: user.role_id,
      roleName: user.roles.name,
      permissions,
      hasPinConfigured: Boolean(user.pos_pin_hash),
    };
  }

  // ==========================================
  // GESTIÓN DE USUARIOS
  // ==========================================
  async findAllUsers() {
    const users = await this.prisma.users.findMany({
      orderBy: { created_at: 'asc' },
      include: {
        roles: true,
      },
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      username: u.username,
      fullName: u.full_name,
      role: u.role_id,
      roleName: u.roles.name,
      isActive: u.is_active,
      hasPinConfigured: Boolean(u.pos_pin_hash),
      createdAt: u.created_at,
    }));
  }

  async createUser(dto: any) {
    const existing = await this.prisma.users.findFirst({
      where: {
        OR: [
          { email: dto.email.toLowerCase() },
          { username: dto.username.toLowerCase() },
        ],
      },
    });

    if (existing) {
      throw new ForbiddenException('El correo o el nombre de usuario ya se encuentra registrado');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const pinHash = dto.posPin ? await bcrypt.hash(dto.posPin, 10) : null;

    const newUser = await this.prisma.users.create({
      data: {
        email: dto.email.toLowerCase(),
        username: dto.username.toLowerCase(),
        full_name: dto.fullName,
        password_hash: passwordHash,
        pos_pin_hash: pinHash,
        role_id: dto.roleId,
      },
      include: {
        roles: true,
      },
    });

    return {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      fullName: newUser.full_name,
      role: newUser.role_id,
      roleName: newUser.roles.name,
      isActive: newUser.is_active,
      hasPinConfigured: Boolean(newUser.pos_pin_hash),
      createdAt: newUser.created_at,
    };
  }

  async updateUser(id: string, dto: any) {
    const existing = await this.prisma.users.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.email && dto.email.toLowerCase() !== existing.email) {
      const emailTaken = await this.prisma.users.findFirst({
        where: { email: dto.email.toLowerCase(), NOT: { id } },
      });
      if (emailTaken) throw new ForbiddenException('El correo ya está en uso por otro usuario');
    }

    if (dto.username && dto.username.toLowerCase() !== existing.username) {
      const userTaken = await this.prisma.users.findFirst({
        where: { username: dto.username.toLowerCase(), NOT: { id } },
      });
      if (userTaken) throw new ForbiddenException('El nombre de usuario ya está en uso');
    }

    const data: any = {};
    if (dto.email !== undefined) data.email = dto.email.toLowerCase();
    if (dto.username !== undefined) data.username = dto.username.toLowerCase();
    if (dto.fullName !== undefined) data.full_name = dto.fullName;
    if (dto.roleId !== undefined) data.role_id = dto.roleId;
    if (dto.isActive !== undefined) data.is_active = Boolean(dto.isActive);
    if (dto.password && dto.password.trim().length > 0) {
      data.password_hash = await bcrypt.hash(dto.password, 10);
    }
    if (dto.posPin && dto.posPin.trim().length === 4) {
      data.pos_pin_hash = await bcrypt.hash(dto.posPin, 10);
    }

    const updated = await this.prisma.users.update({
      where: { id },
      data,
      include: { roles: true },
    });

    return {
      id: updated.id,
      email: updated.email,
      username: updated.username,
      fullName: updated.full_name,
      role: updated.role_id,
      roleName: updated.roles.name,
      isActive: updated.is_active,
      hasPinConfigured: Boolean(updated.pos_pin_hash),
      createdAt: updated.created_at,
    };
  }
}
