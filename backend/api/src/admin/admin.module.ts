import { Module } from '@nestjs/common';
import { AdminAuthController, AdminController } from './admin.controller.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminService } from './admin.service.js';
import { AdminTokenGuard } from './admin-token.guard.js';

@Module({
  controllers: [AdminAuthController, AdminController],
  providers: [AdminAuthService, AdminService, AdminTokenGuard],
})
export class AdminModule {}
