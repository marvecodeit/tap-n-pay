import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Public } from '../common/filters/decorator/public-decorator.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminService } from './admin.service.js';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminLoginDto } from './dto/admin-login.dto.js';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: AdminLoginDto) {
    return this.authService.login(dto);
  }
}

@Public()
@UseGuards(AdminTokenGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('students')
  getStudents() {
    return this.adminService.getStudents();
  }

  @Get('transactions')
  getTransactions() {
    return this.adminService.getPaymentTransactions();
  }
}
