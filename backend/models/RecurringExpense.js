const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES } = require('./Expense');

/**
 * RecurringExpense Schema
 * Stores fixed monthly bills/subscriptions (Rent, WiFi, Gym, Netflix, etc.)
 * that users can log into their expenses with a single click.
 */
const recurringExpenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      enum: {
        values: EXPENSE_CATEGORIES,
        message: `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`,
      },
      required: [true, 'Category is required'],
    },
    dayOfMonth: {
      type: Number,
      required: [true, 'Day of month is required'],
      min: [1, 'Day of month must be between 1 and 28'],
      max: [28, 'Day of month must be between 1 and 28'],
      default: 1,
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastAddedMonth: {
      type: String, // e.g., "2026-12"
      default: null,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'lastAddedMonth must be YYYY-MM'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('RecurringExpense', recurringExpenseSchema);
