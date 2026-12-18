import { createContext, useContext } from 'react';

const CurrencyContext = createContext();

// Prices are charged in Kenya shillings (M-Pesa), so the shop shows KES only.
export function CurrencyProvider({ children }) {
  const formatPrice = (priceKES) => `Ksh ${Math.round(Number(priceKES) || 0).toLocaleString('en-KE')}`;

  return (
    <CurrencyContext.Provider value={{
      currency: 'KSH',
      setCurrency: () => {},
      formatPrice,
      convertPrice: (priceKES) => priceKES,
      availableCurrencies: ['KSH'],
    }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCurrency = () => useContext(CurrencyContext);
