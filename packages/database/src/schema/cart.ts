import { pgTable, uuid, text, timestamp, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './user.js';

// ─── Carts Table ─────────────────────────────────────────────────────────────

export const carts = pgTable('carts', {
  id: uuid('id').defaultRandom().primaryKey(),
  
  // A user can only have one active cart at a time
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
    
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Cart Items Table ─────────────────────────────────────────────────────────

export const cartItems = pgTable('cart_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  
  cartId: uuid('cart_id')
    .references(() => carts.id, { onDelete: 'cascade' })
    .notNull(),
    
  // Since MenuItems are in MongoDB, we store their ObjectId string representation
  menuItemId: text('menu_item_id').notNull(),
  
  quantity: integer('quantity').default(1).notNull(),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(users, {
    fields: [carts.userId],
    references: [users.id],
  }),
  items: many(cartItems),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, {
    fields: [cartItems.cartId],
    references: [carts.id],
  }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type Cart = typeof carts.$inferSelect;
export type NewCart = typeof carts.$inferInsert;
export type CartItem = typeof cartItems.$inferSelect;
export type NewCartItem = typeof cartItems.$inferInsert;
