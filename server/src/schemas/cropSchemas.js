import { z } from 'zod';
import { CROP_CATEGORIES } from '../models/Crop.js';

const harvestDateSchema = z
  .string({ required_error: 'Harvest date is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Harvest date must be a valid date',
  })
  .transform((val) => new Date(val))
  .refine((date) => date >= new Date('2000-01-01'), {
    message: 'Harvest date cannot be earlier than year 2000',
  })
  .refine(
    (date) => {
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 7);
      return date <= maxDate;
    },
    { message: 'Harvest date cannot be more than 7 days in the future' }
  );

const positivePriceSchema = z.coerce
  .number({ invalid_type_error: 'Price per kg must be a number' })
  .finite('Price per kg must be a finite number')
  .min(0.01, 'Price per kg must be at least ₹0.01')
  .max(100000, 'Price per kg seems unrealistically high')
  .transform((n) => Number(n.toFixed(2)));

const nonNegativeQtySchema = z.coerce
  .number({ invalid_type_error: 'Available quantity must be a number' })
  .finite('Available quantity must be a finite number')
  .min(0, 'Available quantity cannot be negative')
  .max(1000000, 'Quantity exceeds maximum limit')
  .transform((n) => Number(n.toFixed(2)));

export const createCropSchema = z.object({
  title: z
    .string({ required_error: 'Crop title is required' })
    .trim()
    .min(2, 'Title must be at least 2 characters')
    .max(100, 'Title cannot exceed 100 characters'),
  category: z.enum(CROP_CATEGORIES, {
    errorMap: () => ({ message: `Category must be one of: ${CROP_CATEGORIES.join(', ')}` }),
  }),
  pricePerKg: positivePriceSchema,
  availableQtyKg: nonNegativeQtySchema,
  harvestDate: harvestDateSchema,
  location: z
    .string({ required_error: 'Location is required' })
    .trim()
    .min(2, 'Location must be at least 2 characters')
    .max(120, 'Location cannot exceed 120 characters'),
});

export const updateCropSchema = z
  .object({
    title: z.string().trim().min(2).max(100).optional(),
    category: z.enum(CROP_CATEGORIES).optional(),
    pricePerKg: positivePriceSchema.optional(),
    availableQtyKg: nonNegativeQtySchema.optional(),
    harvestDate: harvestDateSchema.optional(),
    location: z.string().trim().min(2).max(120).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const cropQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum([...CROP_CATEGORIES, 'all']).optional(),
  maxPrice: z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? undefined : Number(v)))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: 'maxPrice must be a non-negative number',
    }),
  status: z.enum(['available', 'sold_out', 'all']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'qty_desc']).optional(),
});
