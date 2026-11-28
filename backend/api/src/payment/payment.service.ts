import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq, sql } from 'drizzle-orm';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { db } from '../db/index.js';
import { paymentTransaction } from '../db/schema.js';
import type { PaymentTransaction, Student } from '../db/schema.js';
import type { InitializeTransactionDto } from './dto/initialize-transaction.dto.js';
import type {
  PaystackCreateTransactionDto,
  PaystackCreateTransactionResponseDto,
  PaystackCallbackDto,
  PaystackVerifyTransactionResponseDto,
  PaystackWebhookDto,
} from './dto/paystack.dto.js';
import { PaymentStatus } from './dto/paystack.dto.js';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(private readonly configService: ConfigService) {}

  getPaystackConfig(): { publicKey: string } {
    const publicKey = this.configService.get<string>('PAYSTACK_PUBLIC_KEY');
    if (!publicKey) {
      throw new InternalServerErrorException('Payment provider is not configured');
    }

    return { publicKey };
  }

  async initializeTransaction(dto: InitializeTransactionDto, user: Student) {
    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey) {
      throw new InternalServerErrorException('Payment provider is not configured');
    }

    const reference = randomUUID();
    await db
      .insert(paymentTransaction)
      .values({
        userId: user.id,
        amountKobo: dto.amountKobo,
        currency: 'NGN',
        provider: 'paystack',
        reference,
        status: 'pending',
      });

    const callbackUrl = this.configService.get<string>('PAYSTACK_CALLBACK_URL');
    const payload: PaystackCreateTransactionDto = {
      email: user.email,
      amount: dto.amountKobo,
      reference,
      currency: 'NGN',
      metadata: {
        user_id: user.id,
        custom_fields: [
          { display_name: 'Name', variable_name: 'name', value: user.fullname },
          { display_name: 'Email', variable_name: 'email', value: user.email },
        ],
      },
      ...(callbackUrl ? { callback_url: callbackUrl } : {}),
    };

    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as PaystackCreateTransactionResponseDto;
      if (!response.ok || !result.status || !result.data?.authorization_url) {
        throw new Error(result.message || `Paystack returned HTTP ${response.status}`);
      }

      await db
        .update(paymentTransaction)
        .set({ authorizationUrl: result.data.authorization_url, updatedAt: new Date() })
        .where(eq(paymentTransaction.reference, reference));

      return {
        reference: result.data.reference,
        authorizationUrl: result.data.authorization_url,
        accessCode: result.data.access_code,
      };
    } catch (error) {
      await db
        .update(paymentTransaction)
        .set({ status: 'failed', updatedAt: new Date() })
        .where(eq(paymentTransaction.reference, reference));

      this.logger.error(
        `Could not initialize Paystack payment for reference ${reference}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException('Could not initialize payment with Paystack');
    }
  }

  async verifyTransaction(query: PaystackCallbackDto): Promise<PaymentTransaction> {
    const transaction = await db.query.paymentTransaction.findFirst({
      where: eq(paymentTransaction.reference, query.reference),
    });
    if (!transaction) throw new NotFoundException('Payment transaction not found');

    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey) {
      throw new InternalServerErrorException('Payment provider is not configured');
    }

    let result: PaystackVerifyTransactionResponseDto;
    try {
      const response = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(query.reference)}`,
        { headers: { Authorization: `Bearer ${secretKey}` } },
      );
      result = (await response.json()) as PaystackVerifyTransactionResponseDto;
      if (!response.ok || !result.status || !result.data) {
        throw new Error(result.message || `Paystack returned HTTP ${response.status}`);
      }
    } catch (error) {
      this.logger.error(
        `Could not verify Paystack payment ${query.reference}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException('Could not verify payment with Paystack');
    }

    const verified = result.data;
    if (
      verified.reference !== transaction.reference ||
      verified.amount !== transaction.amountKobo ||
      verified.currency?.toUpperCase() !== transaction.currency.toUpperCase()
    ) {
      throw new BadGatewayException('Paystack verification did not match this payment');
    }

    const nextStatus = this.toPaymentStatus(verified.status);
    if (transaction.status !== PaymentStatus.Success && nextStatus === 'success') {
      const paidAt = verified.paid_at ? new Date(verified.paid_at) : null;
      await db.execute(sql`
        WITH candidate AS MATERIALIZED (
          SELECT id, user_id, amount_kobo, reference
          FROM payment_transaction
          WHERE reference = ${transaction.reference} AND status = 'pending'
          FOR UPDATE
        ),
        credited_wallet AS (
          UPDATE "studentWallet" AS wallet
          SET wallet_balance = wallet.wallet_balance + (candidate.amount_kobo::numeric / 100),
              updated_at = NOW()
          FROM candidate
          WHERE wallet.user_id = candidate.user_id
          RETURNING wallet.id AS wallet_id, wallet.user_id, wallet.wallet_balance
        ),
        inserted_ledger AS (
          INSERT INTO "studentWalletTransaction" (
            wallet_id, type, wallet_balance, balance_after, reference, description
          )
          SELECT credited_wallet.wallet_id, 'credit',
                 candidate.amount_kobo::numeric / 100,
                 credited_wallet.wallet_balance,
                 candidate.reference,
                 'Paystack wallet top-up'
          FROM credited_wallet
          JOIN candidate ON candidate.user_id = credited_wallet.user_id
          RETURNING reference
        ),
        finalized_payment AS (
          UPDATE payment_transaction AS payment
          SET status = 'success',
              provider_payment_id = ${verified.id === undefined ? null : String(verified.id)},
              paid_at = ${paidAt && !Number.isNaN(paidAt.getTime()) ? paidAt : null},
              updated_at = NOW()
          FROM candidate
          JOIN inserted_ledger ON inserted_ledger.reference = candidate.reference
          WHERE payment.id = candidate.id
          RETURNING payment.id
        )
        SELECT id FROM finalized_payment
      `);
    } else if (
      transaction.status !== PaymentStatus.Success &&
      (nextStatus === 'failed' || nextStatus === 'abandoned')
    ) {
      await db
        .update(paymentTransaction)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(paymentTransaction.reference, transaction.reference));
    }

    const updated = await db.query.paymentTransaction.findFirst({
      where: eq(paymentTransaction.reference, transaction.reference),
    });
    if (!updated) throw new NotFoundException('Payment transaction not found');
    if (nextStatus === 'success' && updated.status !== 'success') {
      throw new BadGatewayException('Could not credit the verified payment to the wallet');
    }
    return updated;
  }

  async handlePaystackWebhook(
    dto: PaystackWebhookDto,
    signature: string | undefined,
    rawBody: Buffer | undefined,
  ): Promise<boolean> {
    if (!signature || !rawBody) {
      return false;
    }

    let validSignature = false;
    if (signature.startsWith('t=')) {
      const webhookSecret = this.configService.get<string>('PAYSTACK_WEBHOOK_SECRET');
      if (!webhookSecret) return false;

      const parts = signature.split(',').map((part) => part.trim());
      const timestamp = parts.find((part) => part.startsWith('t='))?.slice(2);
      const timestampSeconds = Number(timestamp);
      if (
        !timestamp ||
        !Number.isInteger(timestampSeconds) ||
        Math.abs(Date.now() / 1000 - timestampSeconds) > 300
      ) {
        return false;
      }

      const expected = createHmac('sha512', webhookSecret)
        .update(`${timestamp}.`)
        .update(rawBody)
        .digest();
      const candidates = parts
        .filter((part) => part.startsWith('v1='))
        .map((part) => part.slice(3).split(':').at(-1) ?? '')
        .filter((value) => /^[a-f\d]{128}$/i.test(value));

      validSignature = candidates.some((candidate) => {
        const received = Buffer.from(candidate, 'hex');
        return expected.length === received.length && timingSafeEqual(expected, received);
      });
    } else {
      const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
      if (!secretKey || !/^[a-f\d]{128}$/i.test(signature)) return false;
      const expected = createHmac('sha512', secretKey).update(rawBody).digest();
      const received = Buffer.from(signature, 'hex');
      validSignature = expected.length === received.length && timingSafeEqual(expected, received);
    }

    if (!validSignature) {
      return false;
    }

    if (dto.event === 'charge.success' && dto.data?.reference) {
      await this.verifyTransaction({ reference: dto.data.reference });
    }
    return true;
  }

  async findMany(userId: string): Promise<PaymentTransaction[]> {
    return db.query.paymentTransaction.findMany({
      where: eq(paymentTransaction.userId, userId),
      orderBy: (table, { desc }) => [desc(table.createdAt)],
    });
  }

  private toPaymentStatus(status: string): 'pending' | 'success' | 'failed' | 'abandoned' {
    switch (status) {
      case PaymentStatus.Success:
        return 'success';
      case PaymentStatus.Failed:
        return 'failed';
      case PaymentStatus.Abandoned:
        return 'abandoned';
      default:
        return 'pending';
    }
  }
}
