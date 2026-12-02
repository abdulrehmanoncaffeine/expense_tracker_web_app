// Lightweight, fully-offline keyword matcher that suggests the most likely
// category based on the free-text note the user types. 
// Upgraded with local context, regex word boundaries, and a dynamic learning loop.

const DESI_KEYWORDS = {
  // ---------- Expense ----------
  'food & dining': ['restaurant', 'chai', 'dhaba', 'biryani', 'shawarma', 'samosa', 'foodpanda', 'cheezious', 'kfc', 'mcdonalds', 'dine', 'lunch', 'dinner', 'breakfast', 'food', 'eat', 'meal'],
  'groceries': ['grocery', 'groceries', 'imtiaz', 'metro', 'jalal sons', 'sabzi', 'doodh', 'rashan', 'bazaar', 'mart', 'supermarket', 'market', 'vegetables', 'fruits'],
  'transport': ['indrive', 'yango', 'uber', 'bykea', 'rickshaw', 'careem', 'metro bus', 'orange line', 'fare', 'toll', 'bus', 'commute', 'parking'],
  'fuel': ['petrol', 'diesel', 'cng', 'pso', 'shell', 'total', 'hascol', 'gas station', 'pump', 'fuel'],
  'bills & utilities': ['bill', 'bijli', 'lesco', 'wapda', 'sui gas', 'sngpl', 'ptcl', 'nayatel', 'stormfiber', 'easypaisa', 'jazzcash', 'electric', 'electricity', 'utility', 'utilities'],
  'shopping': ['shopping', 'daraz', 'mall', 'emporium', 'packages', 'clothes', 'j.', 'outfitters', 'shoes', 'store', 'bought', 'purchase'],
  'clothing': ['clothes', 'clothing', 'shirt', 'pants', 'shoes', 'dress', 'jacket', 'outfitters', 'khaadi', 'sapphire', 'gulahmed', 'j.', 'junaid jamshed'],
  'health & medical': ['doctor', 'pharmacy', 'dawai', 'hospital', 'chughtai', 'shaukat khanum', 'clinic', 'checkup', 'panadol', 'medicine', 'medical', 'dental'],
  'education': ['school', 'tuition', 'fee', 'university', 'books', 'stationery', 'hostel', 'giki', 'course', 'exam'],
  'coffee & snacks': ['coffee', 'cafe', 'snack', 'tea', 'latte', 'pastry', 'donut', 'biscuit', 'lays'],
  'rent': ['rent', 'landlord', 'apartment rent', 'monthly rent', 'kiraya'],
  'entertainment': ['movie', 'netflix', 'cinema', 'concert', 'entertainment', 'ticket', 'show'],
  'games & hobbies': ['game', 'games', 'steam', 'playstation', 'xbox', 'hobby', 'toys'],
  'fitness': ['gym', 'fitness', 'workout', 'yoga', 'protein', 'membership'],
  'travel': ['flight', 'hotel', 'travel', 'trip', 'vacation', 'airbnb', 'booking'],
  'pets': ['pet', 'dog', 'cat', 'vet', 'pet food', 'grooming'],
  'subscriptions': ['subscription', 'netflix', 'spotify', 'youtube premium', 'icloud'],
  'phone & internet': ['phone bill', 'load', 'internet', 'wifi bill', 'zong', 'jazz', 'telenor', 'ufone', 'postpaid'],
  'insurance': ['insurance', 'premium payment', 'takaful'],
  'taxes': ['tax', 'taxes', 'fbr'],
  'gifts & donations': ['gift', 'donation', 'charity', 'present', 'sadqa', 'zakat', 'eidi'],
  'kids & family': ['kids', 'children', 'family', 'baby', 'diaper'],
  'beauty & self-care': ['salon', 'haircut', 'spa', 'skincare', 'makeup', 'self-care', 'nails', 'parlour'],
  'home & furniture': ['furniture', 'appliance', 'sofa', 'bed frame', 'decor'],
  'repairs & maintenance': ['repair', 'maintenance', 'fix', 'mechanic', 'plumber', 'electrician'],
  'bank fees': ['bank fee', 'atm fee', 'service charge', 'transfer fee', 'tax'],
  'debt & loans': ['loan payment', 'debt', 'udhaar', 'qarz'],

  // ---------- Income ----------
  'salary': ['salary', 'tankhwa', 'pay', 'income', 'paycheck'],
  'freelance': ['upwork', 'fiverr', 'freelance', 'client', 'gig'],
  'business': ['business', 'sales', 'shop income', 'karobar'],
  'gifts': ['gift received', 'cash gift', 'eidi'],
  'investments': ['dividend', 'investment', 'stocks', 'crypto', 'psx'],
  'interest': ['interest', 'profit', 'munafa'],
  'rental income': ['rental income', 'tenant', 'kiraya'],
  'pocket money': ['pocket money', 'eidi', 'kharchi', 'cash'],
  'bonus': ['bonus'],
  'refund': ['refund', 'reimbursement', 'cashback'],
};

function normalize(text) {
  return (text || '').toLowerCase().trim();
}

/**
 * Returns the list of category IDs that match the given note.
 */
export function suggestCategoryIds(note, categories) {
  const text = normalize(note);
  if (!text || text.length < 2 || !categories?.length) return [];

  // 1. First, check if the app has learned this exact word/phrase previously
  const learnedMappings = JSON.parse(localStorage.getItem('learnedKeywords')) || {};
  if (learnedMappings[text]) {
    return [learnedMappings[text]];
  }

  const scored = categories.map((cat) => {
    const catNameLower = normalize(cat.name);
    const dictKeywords = DESI_KEYWORDS[catNameLower] || [];
    let score = 0;

    // 2. Use Regex Word Boundaries (\b) to prevent partial substring matches
    for (const kw of dictKeywords) {
      const regex = new RegExp(`\\b${kw}\\b`, 'i'); 
      if (regex.test(text)) score += 3;
    }

    // 3. Fallback: Check if the category name itself is in the note
    const nameRegex = new RegExp(`\\b${catNameLower}\\b`, 'i');
    if (nameRegex.test(text)) score += 2;

    return { id: cat.id, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.id);
}

/**
 * Call this when a transaction is saved to help the app learn custom keywords.
 */
export function learnCategoryMapping(note, categoryId) {
  const normalizedNote = normalize(note);
  if (normalizedNote && normalizedNote.length > 2) {
    try {
      const savedMappings = JSON.parse(localStorage.getItem('learnedKeywords')) || {};
      savedMappings[normalizedNote] = categoryId;
      localStorage.setItem('learnedKeywords', JSON.stringify(savedMappings));
    } catch (e) {
      console.error("Failed to save learned keyword", e);
    }
  }
}

/**
 * Retrieves the raw learned mappings object.
 */
export function getLearnedMappings() {
  try {
    return JSON.parse(localStorage.getItem('learnedKeywords')) || {};
  } catch (e) {
    return {};
  }
}

/**
 * Removes a specific keyword from the learned dictionary.
 */
export function removeLearnedMapping(keyword) {
  try {
    const mappings = getLearnedMappings();
    delete mappings[keyword];
    localStorage.setItem('learnedKeywords', JSON.stringify(mappings));
  } catch (e) {
    console.error("Failed to remove keyword", e);
  }
}