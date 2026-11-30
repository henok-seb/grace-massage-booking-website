/**
 * Grace Touch Massage - Input Validation Schemas via Zod
 */

import { z } from 'zod';
import config from '../../config/default.js';

export function normalizePhone(phone) {
  if (!phone) return null;
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  if (/^0[79]\d{8}$/.test(cleaned)) {
    return '+251' + cleaned.substring(1);
  }
  if (/^251[79]\d{8}$/.test(cleaned)) {
    return '+' + cleaned;
  }
  if (/^\+251[79]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^[79]\d{8}$/.test(cleaned)) {
    return '+251' + cleaned;
  }
  return null;
}

export const ClientSchema = z.object({
  fullName: z.string().min(2, 'Client full name must be at least 2 characters'),
  age: z.coerce.number().min(18, 'All clients receiving treatment must be at least 18 years of age')
});

export const BookingSubmissionSchema = z.object({
  packageType: z.enum(['single', 'couple'], {
    errorMap: () => ({ message: 'Package must be either single or couple' })
  }),
  clients: z.array(ClientSchema).min(1, 'At least one client required'),
  phone: z.string().transform((val, ctx) => {
    const normalized = normalizePhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid Ethiopian phone number. Format should be 09XXXXXXXX, 07XXXXXXXX, or +251...'
      });
      return val;
    }
    return normalized;
  }),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  specialNotes: z.string().max(1000).optional().or(z.literal('')),
  serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Service date must be in YYYY-MM-DD format'),
  serviceTime: z.string().regex(/^\d{2}:\d{2}$/, 'Service time must be in HH:MM format'),
  addressFormatted: z.string().min(3, 'Address is required and must be descriptive'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  subcity: z.string().min(2, 'Sub-city is required'),
  buildingDetails: z.string().max(200).optional().or(z.literal('')),
  landmark: z.string().min(2, 'Nearest landmark is required for our mobile therapists'),
  floorApartment: z.string().max(100).optional().or(z.literal('')),
  paymentMethod: z.enum(['telebirr', 'cbe', 'boa'], {
    errorMap: () => ({ message: 'Payment method must be telebirr, cbe, or boa' })
  }),
  paymentReference: z.string().min(4, 'Payment transaction reference number is required'),
  honeypot: z.string().max(0, 'Spam bot detected').optional().or(z.literal('')),
  agreedTerms: z.coerce.boolean().refine((val) => val === true, {
    message: 'You must agree to the Terms of Service and Cancellation Policy'
  }),
  consentedData: z.coerce.boolean().refine((val) => val === true, {
    message: 'You must consent to data processing for service delivery'
  }),
  confirmedPolicy: z.coerce.boolean().refine((val) => val === true, {
    message: 'You must confirm that all clients are 18+ and that services are strictly for women and couples'
  }),
  language: z.enum(['en', 'am']).optional().default('en')
}).superRefine((data, ctx) => {
  // Couple package must have at least 2 clients
  if (data.packageType === 'couple' && data.clients.length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['clients'],
      message: 'Couple Bliss package requires details for both persons'
    });
  }

  // Validate payment reference regex per method
  const methodConfig = config.paymentMethods[data.paymentMethod];
  if (methodConfig?.referenceRegex) {
    const regex = new RegExp(methodConfig.referenceRegex);
    if (!regex.test(data.paymentReference)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['paymentReference'],
        message: `Invalid transaction reference format for ${methodConfig.name}. Expected pattern: ${methodConfig.referencePlaceholder}`
      });
    }
  }
});
