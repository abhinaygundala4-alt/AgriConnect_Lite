import { Router } from 'express';
import {
  createCrop,
  deleteCrop,
  getCropById,
  getMyListings,
  listCrops,
  updateCrop,
} from '../controllers/cropController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createCropSchema,
  cropQuerySchema,
  updateCropSchema,
} from '../schemas/cropSchemas.js';

const router = Router();

router.get('/', validate(cropQuerySchema, 'query'), listCrops);
// Keep /my-listings above /:id so Express doesn't treat it as an ObjectId
router.get('/my-listings', authenticate, requireRole('farmer'), getMyListings);
router.get('/:id', getCropById);
router.post('/', authenticate, requireRole('farmer'), validate(createCropSchema), createCrop);
router.patch(
  '/:id',
  authenticate,
  requireRole('farmer'),
  validate(updateCropSchema),
  updateCrop
);
router.delete('/:id', authenticate, requireRole('farmer'), deleteCrop);

export default router;
