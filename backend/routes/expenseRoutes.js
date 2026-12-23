const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { EXPENSE_CATEGORIES } = require('../models/Expense');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Every route in this file requires a logged-in user
router.use(protect);

/**
 * Helper: convert a "YYYY-MM" string into a [startDate, endDate) UTC range.
 * Returns null if the format is invalid.
 */
const getMonthDateRange = (monthParam) => {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthParam);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1; // JS months are 0-indexed (0 = Jan)

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));
  return { start, end };
};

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
 * Helper: escape regex special characters for safe title search queries.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @route   GET /api/expenses/summary
 * @desc    Return monthly total spent, remaining budget, category breakdown, and 6-month trend
 * @query   ?month=YYYY-MM (optional, defaults to current month)
 * @access  Private
 *
 * IMPORTANT: Defined BEFORE `/:id` so Express doesn't treat "summary" as an expense ID!
 */
router.get('/summary', async (req, res, next) => {
  try {
    const monthStr = req.query.month || getCurrentMonthString();
    const range = getMonthDateRange(monthStr);

    if (!range) {
      return res.status(400).json({
        message: 'Invalid month format. Use YYYY-MM (e.g., 2026-12).',
      });
    }

    // 1. Aggregate this month's expenses grouped by category
    const categoryAgg = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: range.start, $lt: range.end },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Initialize every allowed category at 0 so charts always have predictable keys
    const categoryTotalsMap = {};
    EXPENSE_CATEGORIES.forEach((cat) => {
      categoryTotalsMap[cat] = { total: 0, count: 0 };
    });

    let totalSpent = 0;
    categoryAgg.forEach((item) => {
      const rounded = Number(item.total.toFixed(2));
      categoryTotalsMap[item._id] = { total: rounded, count: item.count };
      totalSpent += item.total;
    });

    totalSpent = Number(totalSpent.toFixed(2));
    const monthlyBudget = Number(req.user.monthlyBudget) || 0;
    const remainingBudget = Number((monthlyBudget - totalSpent).toFixed(2));

    const categoryBreakdown = EXPENSE_CATEGORIES.map((category) => {
      const { total, count } = categoryTotalsMap[category];
      const percentOfSpent = totalSpent > 0 ? Number(((total / totalSpent) * 100).toFixed(1)) : 0;
      const percentOfBudget =
        monthlyBudget > 0 ? Number(((total / monthlyBudget) * 100).toFixed(1)) : 0;

      return {
        category,
        total,
        count,
        percentOfSpent,
        percentOfBudget,
      };
    });

    // 2. Build a 6-month spending trend ending at the selected month (for the Bar chart)
    const [selectedYear, selectedMonth] = monthStr.split('-').map(Number);
    const trendStart = new Date(Date.UTC(selectedYear, selectedMonth - 6, 1, 0, 0, 0, 0));

    const trendAgg = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: trendStart, $lt: range.end },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
    ]);

    const trendMap = {};
    trendAgg.forEach((entry) => {
      const key = `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`;
      trendMap[key] = Number(entry.total.toFixed(2));
    });

    const monthlyTrend = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(selectedYear, selectedMonth - 1 - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      monthlyTrend.push({
        month: key,
        label,
        total: trendMap[key] || 0,
      });
    }

    return res.status(200).json({
      month: monthStr,
      monthlyBudget,
      totalSpent,
      remainingBudget,
      isOverBudget: totalSpent > monthlyBudget,
      percentUsed: monthlyBudget > 0 ? Number(((totalSpent / monthlyBudget) * 100).toFixed(1)) : 0,
      categoryBreakdown,
      monthlyTrend,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   GET /api/expenses
 * @desc    Get all expenses for the logged-in user (newest first)
 * @query   ?month=YYYY-MM &category=Food &search=lunch
 * @access  Private
 */
router.get('/', async (req, res, next) => {
  try {
    const { month, category, search } = req.query;
    const filter = { user: req.user._id };

    // Optional month filter
    if (month) {
      const range = getMonthDateRange(month);
      if (!range) {
        return res.status(400).json({
          message: 'Invalid month format. Use YYYY-MM (e.g., 2026-12).',
        });
      }
      filter.date = { $gte: range.start, $lt: range.end };
    }

    // Optional category filter
    if (category && category !== 'All') {
      if (!EXPENSE_CATEGORIES.includes(category)) {
        return res.status(400).json({
          message: `Invalid category. Use one of: ${EXPENSE_CATEGORIES.join(', ')}`,
        });
      }
      filter.category = category;
    }

    // Optional case-insensitive title search
    if (search && search.trim()) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    return res.status(200).json(expenses);
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   POST /api/expenses
 * @desc    Add a new expense for the logged-in user
 * @access  Private
 */
router.post('/', async (req, res, next) => {
  try {
    const { title, amount, category, date } = req.body;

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

    const expensePayload = {
      user: req.user._id, // Always take the owner from the verified JWT, never req.body
      title: title.trim(),
      amount: parsedAmount,
      category,
    };

    if (date) {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date value' });
      }
      expensePayload.date = parsedDate;
    }

    const expense = await Expense.create(expensePayload);
    return res.status(201).json(expense);
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   PUT /api/expenses/:id
 * @desc    Update an existing expense (only if owned by the logged-in user)
 * @access  Private
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid expense ID' });
    }

    const { title, amount, category, date } = req.body;
    const updates = {};

    if (title !== undefined) updates.title = String(title).trim();
    if (amount !== undefined) {
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({
          message: 'Amount must be a number greater than 0',
        });
      }
      updates.amount = parsedAmount;
    }
    if (category !== undefined) updates.category = category;
    if (date !== undefined) {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date value' });
      }
      updates.date = parsedDate;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided to update' });
    }

    // Match both _id AND user so users cannot modify someone else's expenses
    const updatedExpense = await Expense.findOneAndUpdate(
      { _id: id, user: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    return res.status(200).json(updatedExpense);
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   DELETE /api/expenses/:id
 * @desc    Delete an existing expense (only if owned by the logged-in user)
 * @access  Private
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid expense ID' });
    }

    // Match both _id AND user so users cannot delete someone else's expenses
    const deletedExpense = await Expense.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deletedExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    return res.status(200).json({
      message: 'Expense deleted',
      deletedId: deletedExpense._id,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
