import { z } from 'zod';

export const createOrderSchema = z.object({
  cropId: z
    .string({ required_error: 'cropId is required' })
    .regex(/^[a-fA-F0-9]{24}$/, 'Invalid crop identifier'),
  quantityKg: z.coerce
    .number({ invalid_type_error: 'quantityKg must be a number' })
    .finite('Order quantity must be a finite number')
    .min(0.01, 'Order quantity must be at least 0.01 kg')
    .max(100000, 'Order quantity exceeds maximum allowed per order')
    .transform((n) => Number(n.toFixed(2))),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'cancelled', 'delivered'], {
    errorMap: () => ({
      message: 'Status must be one of: accepted, rejected, cancelled, delivered',
    }),
  }),
});
