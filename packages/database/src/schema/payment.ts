import { pgTable, uuid, text, timestamp, numeric, pgEnum, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './user.js';
import { orders } from './order.js';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const paymentTransactionStatusEnum = pgEnum('payment_transaction_status', [
  'pending',
  'completed',
  'failed'
]);

// ─── Payments Table ───────────────────────────────────────────────────────────

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
    
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
    
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  
  status: paymentTransactionStatusEnum('status').default('pending').notNull(),
  
  provider: text('provider').notNull(), // e.g. stripe, khalti, esewa, etc.
  
  transactionId: text('transaction_id').unique(), // External transaction reference from processor
  
  rawWebhookPayload: jsonb('raw_webhook_payload'),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
