import mongoose from 'mongoose';

export const ORDER_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'delivered'];

export const ALLOWED_FARMER_TRANSITIONS = {
  pending: ['accepted', 'rejected'],
  accepted: ['delivered', 'cancelled'],
  rejected: [],
  cancelled: [],
  delivered: [],
};

const orderSchema = new mongoose.Schema(
  {
    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: true,
    },
    // Snapshots preserve accurate order history even if a crop is edited or deleted later.
    cropTitle: {
      type: String,
      required: true,
      trim: true,
    },
    cropCategory: {
      type: String,
      required: true,
      trim: true,
    },
    cropLocation: {
      type: String,
      required: true,
      trim: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quantityKg: {
      type: Number,
      required: [true, 'Order quantity is required'],
      min: [0.01, 'Order quantity must be greater than 0'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0.01, 'Unit price must be greater than 0'],
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0.01, 'Total price must be greater than 0'],
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
    },
  },
  {
    timestamps: true,
    collection: 'orders',
  }
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ farmer: 1, status: 1, createdAt: -1 });
orderSchema.index({ crop: 1, status: 1 });

export const Order = mongoose.model('Order', orderSchema);
