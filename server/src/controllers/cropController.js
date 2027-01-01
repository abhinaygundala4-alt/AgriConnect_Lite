import { Crop } from '../models/Crop.js';
import { Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { pricePerKg: 1, createdAt: -1 },
  price_desc: { pricePerKg: -1, createdAt: -1 },
  qty_desc: { availableQtyKg: -1, createdAt: -1 },
};

export const listCrops = asyncHandler(async (req, res) => {
  const { search, category, maxPrice, status = 'available', sort = 'newest' } = req.query;

  const filter = {};

  if (status !== 'all') {
    filter.status = status;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (maxPrice !== undefined) {
    filter.pricePerKg = { $lte: maxPrice };
  }

  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  const crops = await Crop.find(filter)
    .populate('farmer', 'name location')
    .sort(SORT_MAP[sort] || SORT_MAP.newest)
    .lean();

  res.status(200).json({
    success: true,
    count: crops.length,
    data: crops,
  });
});

export const getCropById = asyncHandler(async (req, res) => {
  const crop = await Crop.findById(req.params.id).populate('farmer', 'name location').lean();
  if (!crop) {
    throw new ApiError(404, 'Crop listing not found.');
  }

  res.status(200).json({
    success: true,
    data: crop,
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const crops = await Crop.find({ farmer: req.user._id }).sort({ createdAt: -1 }).lean();

  res.status(200).json({
    success: true,
    count: crops.length,
    data: crops,
  });
});

export const createCrop = asyncHandler(async (req, res) => {
  const { title, category, pricePerKg, availableQtyKg, harvestDate, location } = req.body;

  const crop = await Crop.create({
    title,
    category,
    pricePerKg,
    availableQtyKg,
    harvestDate,
    location,
    farmer: req.user._id,
    status: availableQtyKg > 0 ? 'available' : 'sold_out',
  });

  await crop.populate('farmer', 'name location');

  res.status(201).json({
    success: true,
    message: 'Crop listing created successfully.',
    data: crop,
  });
});

export const updateCrop = asyncHandler(async (req, res) => {
  const crop = await Crop.findById(req.params.id);
  if (!crop) {
    throw new ApiError(404, 'Crop listing not found.');
  }

  if (crop.farmer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own crop listings.');
  }

  const allowedFields = [
    'title',
    'category',
    'pricePerKg',
    'availableQtyKg',
    'harvestDate',
    'location',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      crop[field] = req.body[field];
    }
  }

  // pre('save') hook keeps status synced with availableQtyKg
  await crop.save();
  await crop.populate('farmer', 'name location');

  res.status(200).json({
    success: true,
    message: 'Crop listing updated successfully.',
    data: crop,
  });
});

export const deleteCrop = asyncHandler(async (req, res) => {
  const crop = await Crop.findById(req.params.id);
  if (!crop) {
    throw new ApiError(404, 'Crop listing not found.');
  }

  if (crop.farmer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own crop listings.');
  }

  const activeOrderCount = await Order.countDocuments({
    crop: crop._id,
    status: { $in: ['pending', 'accepted'] },
  });

  if (activeOrderCount > 0) {
    throw new ApiError(
      409,
      'Cannot delete this listing while it has pending or accepted orders.'
    );
  }

  await crop.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Crop listing deleted successfully.',
  });
});
