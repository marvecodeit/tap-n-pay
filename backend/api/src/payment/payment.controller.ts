import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser } from '../common/filters/decorator/current-user.decorator.js';
import { Public } from '../common/filters/decorator/public-decorator.js';
import type { Student } from '../db/schema.js';
import {
  PAYSTACK_LEGACY_WEBHOOK_SIGNATURE_KEY,
  PAYSTACK_WEBHOOK_SIGNATURE_KEY,
} from './constants.js';
import { PaystackCallbackDto, type PaystackWebhookDto } from './dto/paystack.dto.js';
import { InitializeTransactionDto } from './dto/initialize-transaction.dto.js';
import { PaymentService } from './payment.service.js';

type RequestWithRawBody = Request & { rawBody?: Buffer };

@Controller('transactions')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Public()
  @Get('paystack/config')
  getPaystackConfig() {
    return this.paymentService.getPaystackConfig();
  }

  @Post('initialize')
  initializeTransaction(
    @Body() dto: InitializeTransactionDto,
    @CurrentUser() user: Student,
  ) {
    return this.paymentService.initializeTransaction(dto, user);
  }

  @Public()
  @Get('callback')
  verifyTransaction(@Query() query: PaystackCallbackDto) {
    return this.paymentService.verifyTransaction(query);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async paymentWebhookHandler(
    @Body() dto: PaystackWebhookDto,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() request: RequestWithRawBody,
  ) {
    const headerValue =
      headers[PAYSTACK_WEBHOOK_SIGNATURE_KEY] ??
      headers[PAYSTACK_LEGACY_WEBHOOK_SIGNATURE_KEY];
    const signature = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    const handled = await this.paymentService.handlePaystackWebhook(
      dto,
      signature,
      request.rawBody,
    );
    if (!handled) throw new BadRequestException('Invalid Paystack webhook signature');

    return { received: true };
  }

  @Get()
  findTransactions(@CurrentUser() user: Student) {
    return this.paymentService.findMany(user.id);
  }
}
