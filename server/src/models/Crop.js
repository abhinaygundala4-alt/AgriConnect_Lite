import mongoose from 'mongoose';

export const CROP_CATEGORIES = ['grain', 'vegetable', 'fruit', 'pulse', 'other'];
export const CROP_STATUSES = ['available', 'sold_out'];

const cropSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Crop title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: {
        values: CROP_CATEGORIES,
        message: 'Category must be one of: grain, vegetable, fruit, pulse, other',
      },
      required: [true, 'Category is required'],
    },
    pricePerKg: {
      type: Number,
      required: [true, 'Price per kg is required'],
      min: [0.01, 'Price per kg must be greater than 0'],
    },
    availableQtyKg: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Available quantity cannot be negative'],
    },
    harvestDate: {
      type: Date,
      required: [true, 'Harvest date is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: CROP_STATUSES,
      default: 'available',
    },
  },
  {
    timestamps: true,
    collection: 'crops',
  }
);

// Keep listing status aligned with available stock on direct saves
cropSchema.pre('save', function syncStatus(next) {
  this.status = this.availableQtyKg > 0 ? 'available' : 'sold_out';
  next();
});

cropSchema.index({ status: 1, category: 1, pricePerKg: 1 });
cropSchema.index({ farmer: 1, createdAt: -1 });
cropSchema.index({ title: 'text' });

export const Crop = mongoose.model('Crop', cropSchema);
