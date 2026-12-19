// Short care notes shown on product pages, by category.
const porcelain = [
  'Wash by hand with warm water and a soft sponge.',
  'Keep gold or silver trim out of the microwave.',
  'Avoid sudden hot to cold changes.',
];
const cutlery = [
  'Dry right after washing to avoid water spots.',
  'Do not soak for long or use bleach.',
  'Decorative sets last longer when washed by hand.',
];
const plastic = [
  'Wash with mild soap and rinse the tap and seal well.',
  'Do not fill with boiling liquids unless the label says so.',
  'Dry fully with the lid off before storing.',
];
const general = [
  'Wipe clean with a damp cloth and mild soap.',
  'Dry before storing.',
];
const map = { cups: porcelain, plates: porcelain, glasses: porcelain, kitchenaccesories: cutlery, cookware: cutlery, knives: cutlery, fancyplastic: plastic };
export const careFor = (slug) => map[slug] || general;
