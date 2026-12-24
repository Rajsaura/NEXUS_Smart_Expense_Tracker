/**
 * Receipt OCR Text Parser
 * --------------------------------------------------------------------------
 * Extracts structured fields (title, amount, date) from raw text produced by
 * Tesseract.js. Kept separate from UI components for easy testing and reuse.
 */

const TOTAL_KEYWORD_REGEX = /\btotal\b/i;
const SUBTOTAL_REGEX = /sub[\s-]*total/i;
const TAX_TOTAL_REGEX = /(tax|gst|cgst|sgst|igst|vat)\s*total/i;

const FALLBACK_AMOUNT_KEYWORDS = [
  /grand\s*total/i,
  /net\s*payable/i,
  /amount\s*payable/i,
  /total\s*payable/i,
  /bill\s*total/i,
  /net\s*amount/i,
  /balance\s*due/i,
  /amount\s*due/i,
  /\bamount\b/i,
  /\bpayable\b/i,
];

// Lines that are receipt metadata/noise rather than the merchant/store name
const IGNORED_TITLE_PATTERNS = [
  /^(tax\s*invoice|invoice|cash\s*memo|receipt|bill|welcome|original|duplicate|customer\s*copy)/i,
  /^(gstin|gst\s*no|cin|pan|fssai|tin|tel|ph|phone|mob|mobile|email|www\.|http)/i,
  /^(date|time|dt|bill\s*no|order\s*no|inv\s*no|receipt\s*no|table|cashier|operator|server|terminal|batch|ref)/i,
  /\b(trans|transaction|mcc|mid|tid|auth|appr|rrn|payment|paid|visa|mastercard|rupay|maestro|upi|card|cash|change)\b/i,
  /\b(sub[\s-]*total|subtotal|grand\s*total|total|tax|cgst|sgst|igst|vat|discount|net\s*payable|amount|balance\s*due)\b/i,
  /\b(thank\s*you|thanks|please\s*visit|visit\s*again|have\s*a\s*nice|save\s*paper|powered\s*by)\b/i,
  // Lines containing a date or time pattern
  /\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/,
  /\b\d{1,2}:\d{2}(:\d{2})?\b/,
  // Purely numeric / dash / symbol lines
  /^[\d\s\-_=*#.:/+()]+$/,
  /^[^a-zA-Z]*$/,
];

// Matches decimal amounts including OCR quirks like comma-for-dot ("2898,08") or spaces ("2898 . 08")
const DECIMAL_AMOUNT_REGEX =
  /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+(?:[.,]\s?\d{2})|\d+\s*[.,]\s*\d{2})\b/gi;

// Matches general currency amounts (including whole numbers)
const AMOUNT_REGEX = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/gi;

/**
 * Cleanly parse a matched amount string (handles Indian commas and OCR spaces/commas before cents).
 */
const parseAmountNumber = (raw) => {
  let cleaned = String(raw).replace(/\s+/g, '');

  // If the string ends with ",dd" (OCR misread decimal dot as comma), turn that last comma into "."
  if (/,\d{2}$/.test(cleaned)) {
    cleaned = cleaned.replace(/,(\d{2})$/, '.$1');
  }

  cleaned = cleaned.replace(/,/g, '');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0 || num >= 10000000) return null;
  return num;
};

/**
 * Extract decimal numbers (e.g., 2898.08) from a single line.
 */
const extractDecimalAmounts = (line) => {
  const results = [];
  let match;
  DECIMAL_AMOUNT_REGEX.lastIndex = 0;

  while ((match = DECIMAL_AMOUNT_REGEX.exec(line)) !== null) {
    const num = parseAmountNumber(match[1]);
    if (num !== null) results.push(num);
  }
  return results;
};

/**
 * Extract all plausible currency amounts from a single line.
 */
const extractLineAmounts = (line, { preferDecimal = false } = {}) => {
  const results = [];
  let match;
  AMOUNT_REGEX.lastIndex = 0;

  while ((match = AMOUNT_REGEX.exec(line)) !== null) {
    const full = match[0];
    const hasCurrencyPrefix = /₹|rs\.?|inr/i.test(full);
    const hasDecimal = /\.\d{1,2}$/.test(match[1]);

    // Avoid mistaking phone numbers, dates, or order IDs for prices
    if (!hasCurrencyPrefix && !hasDecimal && match[1].replace(/,/g, '').length > 6) {
      continue;
    }

    const num = parseAmountNumber(match[1]);
    if (num !== null && (!preferDecimal || hasDecimal || hasCurrencyPrefix)) {
      results.push(num);
    }
  }

  return results;
};

/**
 * Strip leading/trailing garbage symbols from a merchant line and normalize casing.
 */
const cleanMerchantLine = (str) => {
  const cleaned = str
    // Remove leading & trailing non-alphanumeric garbage (dots, pipes, dashes, quotes, stars)
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9)]+$/g, '')
    .replace(/[|*_~`^\\<>[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

  if (!cleaned) return '';

  // Convert ALL-CAPS names like "DOMINOS PIZZA" -> "Dominos Pizza"
  const letters = cleaned.replace(/[^a-zA-Z]/g, '');
  const upperCount = (cleaned.match(/[A-Z]/g) || []).length;
  if (letters.length > 3 && upperCount / letters.length > 0.85) {
    return cleaned.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
  }

  return cleaned;
};

/**
 * Pick the cleanest top merchant line while skipping metadata, symbols, dates, and totals.
 */
const extractMerchantTitle = (lines) => {
  const topLines = lines.slice(0, 8);

  for (const rawLine of topLines) {
    const cleaned = cleanMerchantLine(rawLine);
    if (cleaned.length < 3) continue;
    if (IGNORED_TITLE_PATTERNS.some((re) => re.test(cleaned))) continue;

    // Require strong alphabetic ratio so garbled symbol/digit lines are skipped
    const lettersCount = (cleaned.match(/[a-zA-Z]/g) || []).length;
    if (lettersCount < 3 || lettersCount / cleaned.length < 0.45) continue;

    return cleaned;
  }

  return 'Scanned Receipt';
};

/**
 * Strictly prioritize the line containing TOTAL (excluding SUBTOTAL), preferring
 * decimal currency numbers on that exact same line.
 */
const extractTotalAmount = (lines) => {
  // 1. Strict bottom-up search for TOTAL lines (excluding SUBTOTAL and TAX TOTAL)
  const totalLines = [];
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (SUBTOTAL_REGEX.test(line)) continue;
    if (TOTAL_KEYWORD_REGEX.test(line) && !TAX_TOTAL_REGEX.test(line)) {
      totalLines.push({ line, index: i });
    }
  }

  // First pass: prefer decimal amounts (e.g., 2898.08) on the SAME line as TOTAL
  for (const { line } of totalLines) {
    const decimals = extractDecimalAmounts(line);
    if (decimals.length > 0) {
      return decimals[decimals.length - 1];
    }
  }

  // Second pass: whole-number amounts on the SAME line as TOTAL
  for (const { line } of totalLines) {
    const amounts = extractLineAmounts(line);
    if (amounts.length > 0) {
      return amounts[amounts.length - 1];
    }
  }

  // 2. Fallback keywords (NET PAYABLE, AMOUNT PAYABLE, BALANCE DUE, AMOUNT)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (SUBTOTAL_REGEX.test(line)) continue;
    if (FALLBACK_AMOUNT_KEYWORDS.some((re) => re.test(line))) {
      const decimals = extractDecimalAmounts(line);
      if (decimals.length > 0) return decimals[decimals.length - 1];
      const amounts = extractLineAmounts(line);
      if (amounts.length > 0) return amounts[amounts.length - 1];
    }
  }

  // 3. Final fallback: largest decimal or currency-prefixed amount anywhere on the receipt
  const fallbackAmounts = [];
  for (const line of lines) {
    extractLineAmounts(line, { preferDecimal: true }).forEach((n) => fallbackAmounts.push(n));
  }
  if (fallbackAmounts.length > 0) {
    return Math.max(...fallbackAmounts);
  }

  return null;
};

/**
 * Validate calendar date components and return "YYYY-MM-DD" or null.
 */
const toValidIsoDate = (year, month, day) => {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);

  if (y < 2000 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return null;

  const testDate = new Date(Date.UTC(y, m - 1, d));
  if (
    testDate.getUTCFullYear() !== y ||
    testDate.getUTCMonth() !== m - 1 ||
    testDate.getUTCDate() !== d
  ) {
    return null;
  }

  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

/**
 * Detect common receipt date formats: YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DD/MM/YY.
 */
const extractReceiptDate = (text) => {
  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    const valid = toValidIsoDate(isoMatch[1], isoMatch[2], isoMatch[3]);
    if (valid) return valid;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b/);
  if (dmyMatch) {
    const valid = toValidIsoDate(dmyMatch[3], dmyMatch[2], dmyMatch[1]);
    if (valid) return valid;
  }

  // 3. DD/MM/YY or DD-MM-YY
  const dmyShortMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](\d{2})\b/);
  if (dmyShortMatch) {
    const valid = toValidIsoDate(`20${dmyShortMatch[3]}`, dmyShortMatch[2], dmyShortMatch[1]);
    if (valid) return valid;
  }

  return null;
};

/**
 * Main parser: takes raw OCR text and returns { title, amount, date }.
 */
export function parseReceiptText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { title: 'Scanned Receipt', amount: null, date: null };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return {
    title: extractMerchantTitle(lines),
    amount: extractTotalAmount(lines),
    date: extractReceiptDate(rawText),
  };
}
