import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { admin } from '../db/schema.js';
import type { AdminLoginDto } from './dto/admin-login.dto.js';

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: AdminLoginDto) {
    const email = dto.email.trim().toLowerCase();
    const account = await db.query.admin.findFirst({
      where: eq(admin.email, email),
    });

    if (!account || !(await compare(dto.password, account.passwordHash))) {
      throw new UnauthorizedException('Invalid admin email or password');
    }

    const accessToken = await this.jwtService.signAsync(
      { sub: account.id, email: account.email, role: 'admin' },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '8h',
      },
    );

    return { accessToken, admin: { id: account.id, email: account.email } };
  }
}
