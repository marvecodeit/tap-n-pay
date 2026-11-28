import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { admin } from '../db/schema.js';

@Injectable()
export class AdminTokenGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Admin access token is required');

    try {
      const payload = await this.jwtService.verifyAsync<{
        sub?: string;
        role?: string;
      }>(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
      if (!payload.sub || payload.role !== 'admin') {
        throw new UnauthorizedException('Invalid admin access token');
      }

      const account = await db.query.admin.findFirst({
        columns: { id: true },
        where: eq(admin.id, payload.sub),
      });
      if (!account) throw new UnauthorizedException('Admin account is unavailable');
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired admin access token');
    }
  }
}
