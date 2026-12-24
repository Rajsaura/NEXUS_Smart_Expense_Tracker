const express = require('express');
const mongoose = require('mongoose');
const RecurringExpense = require('../models/RecurringExpense');
const Expense = require('../models/Expense');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All recurring expense routes require a valid JWT token
router.use(protect);

/**
 * Helper: return the current month formatted as "YYYY-MM".
 */
const getCurrentMonthString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * @route   GET /api/recurring
 * @desc    List all recurring expenses for the logged-in user
 * @access  Private
 */
router.get('/', async (req, res, next) => {
  try {
    const items = await RecurringExpense.find({ user: req.user._id }).sort({
      dayOfMonth: 1,
      createdAt: -1,
    });
    return res.status(200).json(items);
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   POST /api/recurring
 * @desc    Create a new recurring monthly expense template
 * @access  Private
 */
router.post('/', async (req, res, next) => {
  try {
    const { title, amount, category, dayOfMonth } = req.body;

    if (!title || amount === undefined || !category) {
      return res.status(400).json({
        message: 'Please provide title, amount, and category',
      });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        message: 'Amount must be a number greater than 0',
      });
    }

    const parsedDay = dayOfMonth === undefined ? 1 : Number(dayOfMonth);
    if (!Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > 28) {
      return res.status(400).json({
        message: 'Day of month must be an integer between 1 and 28',
      });
    }

    const recurring = await RecurringExpense.create({
      user: req.user._id,
      title: String(title).trim(),
      amount: parsedAmount,
      category,
      dayOfMonth: parsedDay,
      active: true,
    });

    return res.status(201).json(recurring);
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   POST /api/recurring/:id/log-now
 * @desc    Log a recurring expense as an actual Expense for the selected/current month
 * @body    { month?: "YYYY-MM" }
 * @access  Private
 */
router.post('/:id/log-now', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid recurring expense ID' });
    }

    const recurring = await RecurringExpense.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!recurring) {
      return res.status(404).json({ message: 'Recurring expense not found' });
    }

    const targetMonth = req.body?.month || getCurrentMonthString();
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(targetMonth);
    if (!match) {
      return res.status(400).json({
        message: 'Invalid month format. Use YYYY-MM (e.g., 2026-12).',
      });
    }

    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const expenseDate = new Date(Date.UTC(year, monthIndex, recurring.dayOfMonth, 0, 0, 0, 0));

    const expense = await Expense.create({
      user: req.user._id,
      title: recurring.title,
      amount: recurring.amount,
      category: recurring.category,
      date: expenseDate,
    });

    recurring.lastAddedMonth = targetMonth;
    await recurring.save();

    return res.status(201).json({
      message: `Logged "${recurring.title}" for ${targetMonth}`,
      expense,
      recurring,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   DELETE /api/recurring/:id
 * @desc    Delete a recurring expense template (owned by the logged-in user)
 * @access  Private
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid recurring expense ID' });
    }

    const deleted = await RecurringExpense.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Recurring expense not found' });
    }

    return res.status(200).json({
      message: 'Recurring expense deleted',
      deletedId: deleted._id,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
