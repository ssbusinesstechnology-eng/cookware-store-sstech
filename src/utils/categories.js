// Shop categories: [url slug, label]
export const categories = [
  ['cookware', 'Cookware'],
  ['knives', 'Knives'],
  ['plates', 'Plates'],
  ['cups', 'Cups'],
  ['glasses', 'Glasses'],
  ['fancyplastic', 'Fancy Plastic'],
  ['kitchenaccesories', 'Kitchen Accessories'],
  ['decor', 'Decor'],
  ['flaskbottles', 'Flask & Bottles'],
  ['mats', 'Mats'],
  ['tray', 'Tray'],
  ['saltshakers', 'Salt Shakers'],
  ['sugardish', 'Sugardish'],
];

const labels = Object.fromEntries(categories);

// Friendly name for a category slug (falls back to the slug)
export const categoryLabel = (slug) => labels[slug] || slug;
