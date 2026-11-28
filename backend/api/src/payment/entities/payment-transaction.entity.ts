// Drizzle table definitions live in db/schema.ts so drizzle-kit can discover them.
// Re-export here to keep payment-domain imports grouped under the payment module.
export {
  paymentTransaction as PaymentTransactionEntity,
  type PaymentTransaction,
  type NewPaymentTransaction,
} from '../../db/schema.js';
