import { z } from 'zod';
import { isValidMobileNumber } from './phone';

export const loginSchema = z.object({
  mobile: z
    .string()
    .min(1, 'Mobile number is required')
    .refine(isValidMobileNumber, 'Please enter a valid mobile number'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export const createUserSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  mobile: z
    .string()
    .min(1, 'Mobile number is required')
    .refine(isValidMobileNumber, 'Please enter a valid mobile number'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  role: z.enum(['ADMIN', 'MEMBER']),
  initialPassword: z.string().min(6, 'Password must be at least 6 characters'),
  preferredLanguage: z.enum(['en', 'gu']).default('en'),
});

export type CreateUserFormData = z.infer<typeof createUserSchema>;
