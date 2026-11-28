import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, user, ip, headers, body } = request;

    // Solo auditar métodos de mutación (POST, PUT, PATCH, DELETE)
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

    const startTime = Date.now();

    return next.handle().pipe(
      tap(async (responseBody) => {
        if (!isMutation) return;

        try {
          const action = `${method} ${url}`;
          const entityName = this.extractEntityName(url);
          const entityId = responseBody?.id || responseBody?.ticket_code || null;

          // Sanitizar el payload para no guardar contraseñas o PINs en claro
          const sanitizedPayload = { ...body };
          if (sanitizedPayload.password) sanitizedPayload.password = '[REDACTED]';
          if (sanitizedPayload.pin) sanitizedPayload.pin = '[REDACTED]';

          await this.prisma.audit_logs.create({
            data: {
              user_id: user?.id || null,
              action,
              entity_name: entityName,
              entity_id: entityId ? String(entityId) : null,
              new_values: sanitizedPayload,
              ip_address: ip || request.connection?.remoteAddress || null,
              user_agent: headers['user-agent'] || null,
            },
          });
        } catch (err) {
          // El logging de auditoría no debe bloquear la transacción principal
          console.error('Error registrando audit log:', err);
        }
      }),
    );
  }

  private extractEntityName(url: string): string {
    const parts = url.split('?')[0].split('/').filter(Boolean);
    // ej. /api/v1/pos/checkout -> pos
    // ej. /api/v1/cash/open -> cash
    return parts.length >= 3 ? parts[2] : 'unknown';
  }
}
