import { formatDateInput, formatMonthLabel } from './formatters.js';

/**
 * Formats a number as "Rs. 25,000.00" (safe for jsPDF default Helvetica font,
 * which does not include the Unicode ₹ glyph).
 */
const formatPdfCurrency = (amount) => {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Generates and downloads a styled dark-navy & teal Monthly Expense Report PDF
 * named `expense-report-YYYY-MM.pdf`.
 *
 * Uses dynamic imports so jsPDF only loads when the user clicks "Export PDF".
 */
export async function exportMonthlyReportPdf({
  summary,
  expenses = [],
  selectedMonth,
  userName = 'User',
}) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  const monthLabel = formatMonthLabel(selectedMonth);
  const generatedOn = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Colors: Dark Navy (#0f172a) & Teal (#0d9488)
  const NAVY = [15, 23, 42];
  const TEAL = [13, 148, 136];
  const SLATE_TEXT = [71, 85, 105];
  const LIGHT_BG = [248, 250, 252];
  const BORDER = [226, 232, 240];
  const RED = [220, 38, 38];
  const EMERALD = [5, 150, 105];

  // 1. Top Dark-Navy Header Band with Teal Accent Strip
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setFillColor(...TEAL);
  doc.rect(0, 36, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Smart Expense Tracker', margin, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(`Monthly Expense Report  |  ${monthLabel}`, margin, 25);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`Prepared for: ${userName}`, margin, 31.5);
  doc.text(`Generated: ${generatedOn}`, pageWidth - margin, 31.5, { align: 'right' });

  // 2. Summary Box (4 KPI Cards)
  const monthlyBudget = Number(summary?.monthlyBudget) || 0;
  const totalSpent =
    summary?.totalSpent !== undefined
      ? Number(summary.totalSpent) || 0
      : expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const remaining = monthlyBudget - totalSpent;
  const isOverBudget = remaining < 0;
  const percentUsed =
    summary?.percentUsed !== undefined
      ? Number(summary.percentUsed) || 0
      : monthlyBudget > 0
      ? Number(((totalSpent / monthlyBudget) * 100).toFixed(1))
      : 0;

  const summaryTop = 46;
  const gap = 3;
  const cardWidth = (pageWidth - margin * 2 - gap * 3) / 4;
  const cardHeight = 22;

  const kpiCards = [
    { label: 'MONTHLY BUDGET', value: formatPdfCurrency(monthlyBudget), color: NAVY },
    { label: 'TOTAL SPENT', value: formatPdfCurrency(totalSpent), color: TEAL },
    {
      label: isOverBudget ? 'OVER BUDGET BY' : 'REMAINING BALANCE',
      value: formatPdfCurrency(Math.abs(remaining)),
      color: isOverBudget ? RED : EMERALD,
    },
    {
      label: 'BUDGET USED',
      value: `${percentUsed}%`,
      color: isOverBudget ? RED : NAVY,
    },
  ];

  kpiCards.forEach((card, index) => {
    const x = margin + index * (cardWidth + gap);
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(x, summaryTop, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(card.label, x + 3.5, summaryTop + 7);

    doc.setFontSize(10);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + 3.5, summaryTop + 16);
  });

  // 3. Category Breakdown Table
  let currentY = summaryTop + cardHeight + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...NAVY);
  doc.text('Category Breakdown', margin, currentY);

  const breakdownRows = (summary?.categoryBreakdown || [])
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .map((item) => [
      item.category,
      String(item.count || 0),
      formatPdfCurrency(item.total),
      `${item.percentOfSpent}%`,
    ]);

  if (breakdownRows.length === 0) {
    breakdownRows.push(['No expenses recorded for this month', '-', 'Rs. 0.00', '0%']);
  }

  autoTable(doc, {
    startY: currentY + 4,
    margin: { left: margin, right: margin },
    head: [['Category', 'Transactions', 'Amount (Rs.)', '% of Total']],
    body: breakdownRows,
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: LIGHT_BG,
    },
    columnStyles: {
      1: { halign: 'center', cellWidth: 28 },
      2: { halign: 'right', cellWidth: 38 },
      3: { halign: 'right', cellWidth: 26 },
    },
  });

  // 4. Itemized Expenses Table
  currentY = (doc.lastAutoTable?.finalY || currentY + 25) + 12;

  if (currentY > pageHeight - 40) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...NAVY);
  doc.text(`Itemized Expenses (${expenses.length})`, margin, currentY);

  const sortedExpenses = expenses
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const expenseRows =
    sortedExpenses.length > 0
      ? sortedExpenses.map((exp) => [
          formatDateInput(exp.date),
          exp.title,
          exp.category,
          formatPdfCurrency(exp.amount),
        ])
      : [['-', 'No expenses recorded for this month', '-', 'Rs. 0.00']];

  autoTable(doc, {
    startY: currentY + 4,
    margin: { left: margin, right: margin },
    head: [['Date', 'Title', 'Category', 'Amount (Rs.)']],
    body: expenseRows,
    theme: 'grid',
    headStyles: {
      fillColor: TEAL,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: LIGHT_BG,
    },
    columnStyles: {
      0: { cellWidth: 26 },
      2: { cellWidth: 28 },
      3: { halign: 'right', cellWidth: 36 },
    },
  });

  // 5. Footer with page numbering across all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Smart Expense Tracker  •  ${monthLabel} Report`,
      margin,
      pageHeight - 8
    );
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  doc.save(`expense-report-${selectedMonth}.pdf`);
}
