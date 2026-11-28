import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export type PaystackCreateTransactionDto = {
  /** Amount in the currency's smallest unit (kobo for NGN). */
  amount: number;
  email: string;
  callback_url?: string;
  reference?: string;
  currency?: string;
  metadata?: PaystackMetadata;
};

export type PaystackMetadata = {
  /** Student UUID from this application's database. */
  user_id: string;
  custom_fields?: PaystackMetadataCustomField[];
};

export type PaystackMetadataCustomField = {
  display_name: string;
  variable_name: string;
  value: string | number;
};

export type PaystackCreateTransactionResponseDto = {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
};

export type PaystackVerifyTransactionResponseDto = {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    id?: number;
    paid_at?: string | null;
  };
};

export type PaystackWebhookDto = {
  event: string;
  data: {
    id?: number;
    domain?: string;
    status?: string;
    reference?: string;
    amount?: number;
    gateway_response?: string;
    paid_at?: string | null;
    created_at?: string;
    channel?: string;
    currency?: string;
    ip_address?: string | null;
    metadata?: PaystackMetadata | Record<string, unknown> | null;
  };
};

export class PaystackCallbackDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reference!: string;
}

export enum PaymentStatus {
  Success = 'success',
  Failed = 'failed',
  Abandoned = 'abandoned',
}
