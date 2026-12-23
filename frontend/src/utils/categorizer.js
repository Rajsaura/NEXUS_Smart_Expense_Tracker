/**
 * Rule-Based Smart Expense Categorizer
 * --------------------------------------------------------------------------
 * Matches keywords inside an expense title to suggest one of the app's
 * standard categories: Food, Travel, Shopping, Education, Bills, Other.
 *
 * Architecture note (for future ML upgrade):
 * This module returns a structured prediction object:
 *   { category, confidence, matchedKeyword, source }
 * Later, you can swap `predictCategory` with an API call to a Python /
 * Scikit-learn Random Forest microservice (see `predictCategoryWithFallback`)
 * without having to change the ExpenseForm UI logic.
 */

export const CATEGORY_KEYWORDS = {
  Food: [
    'pizza',
    'zomato',
    'swiggy',
    'lunch',
    'dinner',
    'breakfast',
    'brunch',
    'canteen',
    'mess',
    'cafe',
    'coffee',
    'tea',
    'chai',
    'burger',
    'biryani',
    'dosa',
    'idli',
    'maggi',
    'sandwich',
    'snack',
    'snacks',
    'restaurant',
    'hotel',
    'food',
    'dominos',
    'kfc',
    'mcdonalds',
    'bakery',
    'cake',
    'ice cream',
    'juice',
    'grocery',
    'groceries',
    'vegetables',
    'fruits',
    'milk',
    'blinkit',
    'zepto',
    'instamart',
  ],
  Travel: [
    'uber',
    'ola',
    'rapido',
    'metro',
    'bus',
    'train',
    'irctc',
    'railway',
    'auto',
    'rickshaw',
    'cab',
    'taxi',
    'petrol',
    'diesel',
    'fuel',
    'cng',
    'flight',
    'indigo',
    'airfare',
    'toll',
    'parking',
    'commute',
    'travel',
    'trip',
    'ticket',
    'fastag',
    'yulu',
  ],
  Shopping: [
    'amazon',
    'flipkart',
    'myntra',
    'ajio',
    'meesho',
    'nykaa',
    'shoes',
    'sneakers',
    'clothes',
    'clothing',
    'shirt',
    'tshirt',
    'jeans',
    'jacket',
    'dress',
    'mall',
    'watch',
    'bag',
    'backpack',
    'wallet',
    'phone',
    'laptop',
    'earphones',
    'headphones',
    'charger',
    'electronics',
    'gadget',
    'shopping',
    'gift',
    'decathlon',
  ],
  Education: [
    'book',
    'books',
    'course',
    'courses',
    'udemy',
    'coursera',
    'edx',
    'tuition',
    'coaching',
    'fee',
    'fees',
    'exam',
    'registration',
    'notebook',
    'notebooks',
    'stationery',
    'pen',
    'pencil',
    'print',
    'xerox',
    'photocopy',
    'college',
    'school',
    'university',
    'library',
    'seminar',
    'workshop',
    'hackathon',
    'textbook',
    'pdf',
  ],
  Bills: [
    'electricity',
    'power',
    'wifi',
    'broadband',
    'internet',
    'rent',
    'hostel',
    'pg',
    'water',
    'gas',
    'cylinder',
    'lpg',
    'recharge',
    'jio',
    'airtel',
    'vi',
    'mobile',
    'postpaid',
    'bill',
    'bills',
    'utility',
    'utilities',
    'maintenance',
    'netflix',
    'spotify',
    'prime',
    'hotstar',
    'subscription',
    'insurance',
    'emi',
    'gym',
  ],
};

// Escape special regex characters in a keyword
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Predicts an expense category from its title using word-boundary keyword matching.
 * Returns `null` if no rule matches.
 */
export function predictCategory(title) {
  if (!title || typeof title !== 'string') return null;

  const normalized = title.toLowerCase().trim();
  if (normalized.length < 2) return null;

  // Score each category by how many distinct keywords match.
  // Ties break by: (1) earliest keyword match in the title, then (2) longest keyword.
  let bestMatch = null;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let hitCount = 0;
    let bestKeyword = '';
    let earliestIndex = Infinity;

    for (const keyword of keywords) {
      // `\b` prevents false positives like "pen" matching "spent" or "bus" matching "business"
      const pattern = new RegExp(`\\b${escapeRegex(keyword)}\\b`, 'i');
      const match = pattern.exec(normalized);
      if (match) {
        hitCount += 1;
        if (match.index < earliestIndex) {
          earliestIndex = match.index;
        }
        if (keyword.length > bestKeyword.length) {
          bestKeyword = keyword;
        }
      }
    }

    if (hitCount > 0) {
      const isBetter =
        !bestMatch ||
        hitCount > bestMatch.hitCount ||
        (hitCount === bestMatch.hitCount && earliestIndex < bestMatch.earliestIndex) ||
        (hitCount === bestMatch.hitCount &&
          earliestIndex === bestMatch.earliestIndex &&
          bestKeyword.length > bestMatch.matchedKeyword.length);

      if (isBetter) {
        bestMatch = {
          category,
          hitCount,
          earliestIndex,
          matchedKeyword: bestKeyword,
          // Simple confidence heuristic (0.82 for 1 keyword, higher for multiple hits)
          confidence: Math.min(0.98, 0.7 + hitCount * 0.12),
          source: 'rule-based',
        };
      }
    }
  }

  return bestMatch
    ? {
        category: bestMatch.category,
        confidence: bestMatch.confidence,
        matchedKeyword: bestMatch.matchedKeyword,
        source: bestMatch.source,
      }
    : null;
}

/**
 * Future ML Microservice Adapter (placeholder for Python / Scikit-learn service)
 * -----------------------------------------------------------------------------
 * When you deploy an ML model (e.g., Flask/FastAPI + Random Forest), set
 * VITE_ML_API_URL in frontend/.env and call this async helper instead.
 * If the ML service is offline, it safely falls back to `predictCategory`.
 */
export async function predictCategoryWithFallback(title) {
  const mlEndpoint = import.meta.env?.VITE_ML_API_URL;
  if (mlEndpoint && title?.trim()) {
    try {
      const response = await fetch(`${mlEndpoint}/categorize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data?.category) {
          return {
            category: data.category,
            confidence: data.confidence ?? 0.85,
            matchedKeyword: null,
            source: 'ml-model',
          };
        }
      }
    } catch {
      // Silently fall back to rule-based matching if the ML service is unavailable
    }
  }
  return predictCategory(title);
}
