
const mongoose = require('mongoose');

const creditCardSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    institution: {
      type: String,
      required: true,
      trim: true,
    },


        creditLimit: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: function (value) {
                    if (
                        typeof value !== 'number' ||
                        !Number.isFinite(value) ||
                        value < 0
                    ) {
                        return false;
                    }

                    const limitCents = Math.round(value * 100);

                    return (
                        Number.isSafeInteger(limitCents) &&
                        value === limitCents / 100
                    );
                },
                message: 'O limite de crédito deve ser um valor numérico não negativo, com no máximo duas casas decimais e dentro do intervalo monetário permitido.',
            },
        },


    closingDay: {
      type: Number,
      required: true,
      min: 1,
      max: 31,
      validate: Number.isInteger,
    },

    dueDay: {
      type: Number,
      required: true,
      min: 1,
      max: 31,
      validate: Number.isInteger,
    },

    active: {
      type: Boolean,
      default: true,
    },

    notes: {
      type: String,
      trim: true,
      default: '',
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);


creditCardSchema.index(
    { name: 1, institution: 1 },
    {
        unique: true,
        collation: {
            locale: 'pt',
            strength: 2,
        },
    }
);


module.exports = mongoose.model(
  'CreditCard',
  creditCardSchema
);
