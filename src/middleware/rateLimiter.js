/**
 * Grace Touch Massage - Rate Limiting Middleware
 * Protects lookup, cancellation, booking submission, and login endpoints from abuse
 */

import rateLimit from 'express-rate-limit';

// Standard API Rate Limiter
export const standardApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' }
});

// Sensitive Booking Lookup & Cancellation Limiter (Strict brute-force prevention)
export const lookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Maximum 15 lookups per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many lookup attempts. For security reasons, please try again in 15 minutes.' }
});

// Booking Submission Limiter
export const bookingSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many booking attempts. Please wait a few minutes before trying again.' }
});

// Admin Login Attempt Limiter
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again after 15 minutes.' }
});
