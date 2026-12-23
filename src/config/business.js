// Verified business details. Change them here and every page updates.
export const business = {
  name: 'Advenco Kitchenware',
  tagline: 'Kitchenware, hotel supplies and decor since 2018',
  whatsappNumber: '254726380266',
  phoneDisplay: '0726 380 266',
  phoneHref: 'tel:+254726380266',
  email: 'kitchenwishhouseholds@gmail.com',
  address: 'Kamukunji Gateway Mall, 2nd Floor, Shop 24, Nairobi',
  hours: 'Mon-Sat: 8AM-6PM',
};

// M-Pesa Buy Goods till. Public payment details, safe to show on the site.
export const till = { number: '5695208', name: 'Kitchenwish Households' };

export const whatsappLink = (text) =>
  `https://wa.me/${business.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// Seasonal theme. Turns itself off after the end date, no edit needed.
export const christmas = {
  until: new Date('2027-01-06T23:59:59+03:00'),
  giftMessage: 'Hello Advenco Kitchenware, I would like help choosing a Christmas gift set.',
};
export const isChristmas = () => Date.now() <= christmas.until.getTime();
