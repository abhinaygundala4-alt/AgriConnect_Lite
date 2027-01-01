import { Crop } from '../models/Crop.js';
import { ALLOWED_FARMER_TRANSITIONS, Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function roundMoney(value) {
  return Number(value.toFixed(2));
}

async function restoreCropStock(cropId, quantityKg) {
  await Crop.findByIdAndUpdate(cropId, [
    {
      $set: {
        availableQtyKg: {
          $round: [{ $add: ['$availableQtyKg', quantityKg] }, 2],
        },
        status: 'available',
      },
    },
  ]);
}

export const createOrder = asyncHandler(async (req, res) => {
  const { cropId, quantityKg } = req.body;

  // Atomic stock deduction using an aggregation pipeline update so inventory
  // check, subtraction, and sold_out status transition happen in a single op.
  const updatedCrop = await Crop.findOneAndUpdate(
    {
      _id: cropId,
      status: 'available',
      availableQtyKg: { $gte: quantityKg },
    },
    [
      {
        $set: {
          availableQtyKg: {
            $round: [{ $subtract: ['$availableQtyKg', quantityKg] }, 2],
          },
        },
      },
      {
        $set: {
          status: {
            $cond: [{ $lte: ['$availableQtyKg', 0] }, 'sold_out', 'available'],
          },
        },
      },
    ],
    { new: true }
  );

  if (!updatedCrop) {
    const existingCrop = await Crop.findById(cropId).select('availableQtyKg status title').lean();
    if (!existingCrop) {
      throw new ApiError(404, 'Crop listing not found.');
    }
    if (existingCrop.status === 'sold_out' || existingCrop.availableQtyKg <= 0) {
      throw new ApiError(409, `${existingCrop.title} is currently sold out.`);
    }
    throw new ApiError(
      409,
      `Insufficient stock. Only ${existingCrop.availableQtyKg} kg available.`
    );
  }

  const unitPrice = roundMoney(updatedCrop.pricePerKg);
  const totalPrice = roundMoney(unitPrice * quantityKg);

  let order;
  try {
    order = await Order.create({
      crop: updatedCrop._id,
      cropTitle: updatedCrop.title,
      cropCategory: updatedCrop.category,
      cropLocation: updatedCrop.location,
      buyer: req.user._id,
      farmer: updatedCrop.farmer,
      quantityKg,
      unitPrice,
      totalPrice,
      status: 'pending',
    });
  } catch (err) {
    // Compensating rollback if order persistence fails after stock deduction
    await restoreCropStock(updatedCrop._id, quantityKg);
    throw err;
  }

  await order.populate([
    { path: 'crop', select: 'title category location harvestDate availableQtyKg status' },
    { path: 'farmer', select: 'name location' },
    { path: 'buyer', select: 'name location' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    data: order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ buyer: req.user._id })
    .populate('crop', 'title category location harvestDate pricePerKg status')
    .populate('farmer', 'name location')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

export const getIncomingOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ farmer: req.user._id })
    .populate('crop', 'title category location availableQtyKg status')
    .populate('buyer', 'name location email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const orderId = req.params.id;

  const existingOrder = await Order.findById(orderId);
  if (!existingOrder) {
    throw new ApiError(404, 'Order not found.');
  }

  if (existingOrder.buyer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only cancel your own orders.');
  }

  if (existingOrder.status !== 'pending') {
    throw new ApiError(
      409,
      `Only pending orders can be cancelled by the buyer. Current status is '${existingOrder.status}'.`
    );
  }

  // Conditional update guarantees concurrent cancel/accept/reject cannot double-restore stock.
  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      buyer: req.user._id,
      status: 'pending',
    },
    { $set: { status: 'cancelled' } },
    { new: true }
  );

  if (!updatedOrder) {
    throw new ApiError(409, 'Order status was updated by another request. Please refresh.');
  }

  await restoreCropStock(updatedOrder.crop, updatedOrder.quantityKg);

  await updatedOrder.populate([
    { path: 'crop', select: 'title category location harvestDate pricePerKg status' },
    { path: 'farmer', select: 'name location' },
  ]);

  res.status(200).json({
    success: true,
    message: 'Order cancelled and stock restored.',
    data: updatedOrder,
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus } = req.body;
  const orderId = req.params.id;

  const existingOrder = await Order.findById(orderId);
  if (!existingOrder) {
    throw new ApiError(404, 'Order not found.');
  }

  if (existingOrder.farmer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only manage orders for your own crops.');
  }

  const allowedNext = ALLOWED_FARMER_TRANSITIONS[existingOrder.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      409,
      `Cannot transition order from '${existingOrder.status}' to '${nextStatus}'.`
    );
  }

  // Conditional update guarantees concurrent requests cannot double-restore stock.
  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      farmer: req.user._id,
      status: existingOrder.status,
    },
    { $set: { status: nextStatus } },
    { new: true }
  );

  if (!updatedOrder) {
    throw new ApiError(409, 'Order status was updated by another request. Please refresh.');
  }

  // Both rejecting a pending order and cancelling an accepted order return stock.
  if (nextStatus === 'rejected' || nextStatus === 'cancelled') {
    await restoreCropStock(updatedOrder.crop, updatedOrder.quantityKg);
  }

  await updatedOrder.populate([
    { path: 'crop', select: 'title category location availableQtyKg status' },
    { path: 'buyer', select: 'name location email' },
  ]);

  res.status(200).json({
    success: true,
    message: `Order marked as ${nextStatus}.`,
    data: updatedOrder,
  });
});
