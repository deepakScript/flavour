import { db, eq } from "@repo/database";
import { users, type User, type NewUser } from "@repo/database/schema/user.js";

export class AuthRepository {
  /**
   * Find user by unique email address
   */
  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    return user;
  }

  /**
   * Find user by unique Google ID (OAuth sub claim)
   */
  async findByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.googleId, googleId))
      .limit(1);

    return user;
  }

  /**
   * Find user by unique Primary Key ID
   */
  async findById(id: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user;
  }

  /**
   * Create and persist a new User record in database
   */
  async create(userData: NewUser): Promise<User> {
    const [newUser] = await db
      .insert(users)
      .values({
        ...userData,
        email: userData.email.toLowerCase(),
      })
      .returning();

    return newUser;
  }

  /**
   * Link Google ID to existing user account by User ID
   */
  async updateGoogleId(
    userId: string,
    googleId: string,
    avatarUrl?: string
  ): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        googleId,
        ...(avatarUrl ? { avatarUrl } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    return updatedUser;
  }
}

export const authRepository = new AuthRepository();
