import { pgTable, uuid, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. Define the Restaurant System Roles Enum
export const userRoleEnum = pgEnum('user_role', [
  'customer',   // Can place restaurant orders
  'chef',       // Can manage the kitchen queue
  'driver',     // Can fulfill delivery logistics
  'manager',    // Can edit menus and manage staff
  'admin'       // Global infrastructure access
]);

// 2. The Core Users Table
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  
  // Profile Details
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  phoneNumber: text('phone_number'), // Critical for restaurant drivers/customers
  avatarUrl: text('avatar_url'),
  
  // Access Control
  role: userRoleEnum('role').default('customer').notNull(),
  
  // Dual Authentication Channels
  googleId: text('google_id').unique(), // For Google OAuth 'sub' claim
  passwordHash: text('password_hash'),   // Nullable for pure-Google signups
  
  // Metadata Auditing
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. The Refresh Tokens Table (Connected to Users)
export const refreshTokens = pgTable('refresh_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  
  // Foreign Key linking back to the user
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' }) // If user is deleted, wipe active logins
    .notNull(),
    
  token: text('token').notNull().unique(), // The signed JWT refresh token string
  expiresAt: timestamp('expires_at').notNull(), // Matches the 7-day token lifespan
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Define Drizzle Relations (Optional, but gives you powerful join querying syntax)
export const usersRelations = relations(users, ({ many }) => ({
  refreshTokens: many(refreshTokens),
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, {
    fields: [refreshTokens.userId],
    references: [users.id],
  }),
}));

// 5. TypeScript Inference Types for the backend
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type RefreshToken = typeof refreshTokens.$inferSelect;
