import { Router } from 'express';
import {
  cancelOrder,
  createOrder,
  getIncomingOrders,
  getMyOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, updateOrderStatusSchema } from '../schemas/orderSchemas.js';

const router = Router();

router.post('/', authenticate, requireRole('buyer'), validate(createOrderSchema), createOrder);
router.get('/my-orders', authenticate, requireRole('buyer'), getMyOrders);
router.patch('/:id/cancel', authenticate, requireRole('buyer'), cancelOrder);
router.get('/incoming', authenticate, requireRole('farmer'), getIncomingOrders);
router.patch(
  '/:id/status',
  authenticate,
  requireRole('farmer'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

export default router;
