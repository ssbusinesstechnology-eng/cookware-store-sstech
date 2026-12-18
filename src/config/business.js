// Verified business details. Change them here and every page updates.
export const business = {
  name: 'Cookware',
  tagline: 'Kitchenware, hotel supplies and decor since 2018',
  whatsappNumber: '254708542589',
  phoneDisplay: '+254 708 542 589',
  phoneHref: 'tel:+254708542589',
  email: 'cookwarekitchenwish@gmail.com',
  address: 'Kamukunji Gateway Mall, 2nd Floor, Shop 24, Nairobi',
  hours: 'Mon-Sat: 8AM-6PM',
};

export const whatsappLink = (text) =>
  `https://wa.me/${business.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
