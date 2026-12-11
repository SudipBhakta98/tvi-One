import mongoose from 'mongoose';

const supplierEntrySchema = new mongoose.Schema({
  supplierName: {
    type: String,
    required: true,
    trim: true
  },
  sapCode: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  contactDetails: {
    contactPerson: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true }
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

const librarySchema = new mongoose.Schema({
  componentName: {
    type: String,
    required: true,
    trim: true
  },
  componentNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  imageUrl: {
    type: String,
    trim: true,
    default: ''
  },
  suppliers: {
    type: [supplierEntrySchema],
    default: []
  }
}, { timestamps: true });

librarySchema.index({ componentNumber: 1, 'suppliers.supplierName': 1 });
librarySchema.index({ componentName: 1, 'suppliers.sapCode': 1 });

export default mongoose.model('Library', librarySchema);