const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['payable', 'receivable'],
    required: true,
  },

  status: {
    type: String,
    enum: [
      'pending',
      'paid',
      'received',
      'cancelled',
      'overdue',
    ],
    default: 'pending',
  },

  description: {
    type: String,
    required: true,
    trim: true,
  },

  person: {
    type: String,
    default: '',
    trim: true,
  },

  amount: {
    type: Number,
    required: true,
    min: 0.01,
  },

  dueDate: {
    type: Date,
    required: true,
  },

  paymentDate: {
    type: Date,
    default: null,
  },

  category: {
    type: String,
    default: '',
  },

  channel: {
    type: String,
    default: '',
  },

  costCenter: {
    type: String,
    default: '',
  },

  paymentMethod: {
    type: String,
    default: '',
    },

    creditCard: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CreditCard',
        default: null,
    },
    
    invoiceCycle: {
        type: String,
        default: null,
        trim: true,
        match: /^[1-9]\d{3}-(0[1-9]|1[0-2])$/,
    },

    invoiceItems: [
        {
            sourceEntry: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Entry',
                required: true,
            },

            installmentNumber: {
                type: Number,
                required: true,
                min: 1,
                validate: Number.isInteger,
            },

            totalInstallments: {
                type: Number,
                required: true,
                min: 1,
                validate: Number.isInteger,
            },

            amount: {
                type: Number,
                required: true,
                min: 0.01,
            },
        },
    ],

  notes: {
    type: String,
    default: '',
    trim: true,
  },

  deleted: {
    type: Boolean,
    default: false,
  },

  deletedAt: {
    type: Date,
    default: null,
  },

  generatedEntry: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Entry',
  default: null,
},

entryGenerated: {
  type: Boolean,
  default: false,
},

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

accountSchema.index({ type: 1, status: 1 });
accountSchema.index({ dueDate: 1 });
accountSchema.index({ deleted: 1 });



accountSchema.index(
    { creditCard: 1, invoiceCycle: 1 },
    {
        unique: true,
        partialFilterExpression: {
            creditCard: { $type: 'objectId' },
            invoiceCycle: { $type: 'string' },
            type: 'payable',
            deleted: false,
        },
    }
);

module.exports = mongoose.model('Account', accountSchema);
