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


const attachmentSchema = new mongoose.Schema({
  file_name: { type: String, required: true, trim: true },
  file_type: { type: String, default: "" },
  file_size: { type: Number, default: 0, min: 0 },
  url: { type: String, default: "" },
  file_path: { type: String, default: "" },
  storage_provider: { type: String, enum: ["PENDING_CLOUD_UPLOAD", "CLOUD", "LOCAL", "S3"], default: "LOCAL" },
  uploaded_at: { type: Date, default: Date.now },
}, { _id: true });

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
  },material_type:{
    type: String,
    trim: true,
    default: ''
  },
  specifications: {
    type: String,
    trim: true,
    default: '' 
  },
  finish: {
    type: String,
    trim: true,
    default: ''
  },
  weight: {
    type: Number,
    min: 0,
    default: 0
  },
  dimensions: {
    length: { type: Number, min: 0, default: 0 },
    width: { type: Number, min: 0, default: 0 },
    height: { type: Number, min: 0, default: 0 }
  },
    image: { type: [attachmentSchema], default: [] },
  attachments: { type: [attachmentSchema], default: [] },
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