import { z } from "zod";

// Schema for standard Email & Password registration
export const registerUserSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters long"),
    email: z.string().email("Invalid email address format"),
    password: z.string().min(6, "Password must be at least 6 characters long"),
    phoneNumber: z.string().optional(),
    avatarUrl: z.string().url("Invalid avatar URL format").optional(),
    role: z
      .enum(["customer", "chef", "driver", "manager", "admin"])
      .optional()
      .default("customer"),
  }),
});

// Schema for Google OAuth registration/login
export const registerGoogleUserSchema = z.object({
  body: z
    .object({
      idToken: z.string().optional(),
      googleId: z.string().optional(),
      email: z.string().email("Invalid email address format"),
      name: z.string().min(1, "Name is required"),
      avatarUrl: z.string().url("Invalid avatar URL format").optional(),
      role: z
        .enum(["customer", "chef", "driver", "manager", "admin"])
        .optional()
        .default("customer"),
    })
    .refine((data) => Boolean(data.idToken || data.googleId), {
      message: "Either idToken or googleId must be provided for Google registration",
      path: ["idToken"],
    }),
});

export type RegisterUserDto = z.infer<typeof registerUserSchema>["body"];
export type RegisterGoogleUserDto = z.infer<typeof registerGoogleUserSchema>["body"];
