import { z } from "zod";

export const LoginSchema = z.object({
  username: z.string().min(1).max(50),
  password: z.string().min(1).max(200),
});

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(200),
    confirmPassword: z.string().min(8).max(200),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const CreateUserSchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-z0-9._-]+$/i),
  email: z.string().email(),
  fullName: z.string().min(2).max(150),
  phone: z.string().max(20).optional().nullable(),
  password: z.string().min(8).max(200),
  roles: z
    .array(z.enum(["owner", "manager", "cashier", "auditor"]))
    .min(1)
    .default(["cashier"]),
});

export type LoginDto = z.infer<typeof LoginSchema>;
export type CreateUserDto = z.infer<typeof CreateUserSchema>;
