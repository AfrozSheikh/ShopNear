import mongoose from 'mongoose';
import { AUDIT_ACTIONS } from '../config/constants.js';

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userEmail: String,
    userRole: String,
    action: {
      type: String,
      enum: Object.values(AUDIT_ACTIONS),
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: [
        'User',
        'Shop',
        'Product',
        'Inventory',
        'Order',
        'Payment',
        'CreditAccount',
        'CatalogCategory',
        'CatalogSubcategory',
        'Brand',
        'MasterProduct',
        'ProductVariant',
        'ProductType',
        'AttributeDefinition',
        'ShopInventory',
        'Service',
        'Appointment',
        'ContentReview',
        'ResearchReport',
        'AiContent',
      ],
      required: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    changes: {
      before: mongoose.Schema.Types.Mixed,
      after: mongoose.Schema.Types.Mixed,
      modified: [String],
    },
    metadata: {
      ipAddress: String,
      userAgent: String,
      method: String,
      url: String,
      timestamp: Date,
    },
    description: String,
    status: {
      type: String,
      enum: ['success', 'failure'],
      default: 'success',
    },
    errorMessage: String,
    sessionId: String,
    requestId: String,
    isSensitive: {
      type: Boolean,
      default: false,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      index: true,
    },
  },
  {
    timestamps: true,
    expires: '90d', // Auto-delete logs after 90 days
  }
);

// Indexes for efficient querying
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ requestId: 1 });

// Pre-save middleware
auditLogSchema.pre('save', function (next) {
  if (!this.metadata.timestamp) {
    this.metadata.timestamp = new Date();
  }
  next();
});

// Static method to create audit log
auditLogSchema.statics.log = async function ({
  user,
  action,
  entityType,
  entityId,
  changes = null,
  metadata = {},
  description = '',
  status = 'success',
  errorMessage = null,
  shop = null,
  session = null,
}) {
  try {
    const logData = {
      user: user._id || user,
      userEmail: user.email,
      userRole: user.role,
      action,
      entityType,
      entityId,
      changes,
      metadata,
      description,
      status,
      errorMessage,
      shop,
      requestId: metadata.requestId,
    };

    const options = session ? { session } : {};
    return await this.create([logData], options);
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw - audit logging should not break main flow
    return null;
  }
};

// Static method to get activity feed for an entity
auditLogSchema.statics.getEntityActivity = async function (entityType, entityId, limit = 50) {
  return this.find({ entityType, entityId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'fullName email')
    .lean();
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
