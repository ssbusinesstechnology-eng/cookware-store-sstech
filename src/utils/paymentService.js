/**
 * Payment helpers for the shop.
 *
 * Orders are created on the server (place_order in the database) and paid
 * with M-Pesa STK Push. The browser never sends an amount: the payment
 * function reads the total from the order itself.
 */
import { supabase } from './supabaseClient';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function callFunction(name, body) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    return { ok: false, status: 401, data: { error: 'Please sign in to continue' } };
  }
  const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The signed-in customer's token tells the function who is paying.
      Authorization: `Bearer ${session.access_token}`,
      apikey: SUPABASE_KEY,
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data;
  try {
    data = text && text.trim() ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${response.status}` };
  }
  return { ok: response.ok, status: response.status, data };
}

export const MpesaService = {
  /**
   * Ask M-Pesa to send a payment prompt to the customer's phone.
   * @param {string} phoneNumber - the M-Pesa number, e.g. 0712345678
   * @param {string} orderRef - reference returned by placeOrder()
   */
  initiateStkPush: async (phoneNumber, orderRef) => {
    try {
      const { ok, data } = await callFunction('mpesa-SDK-push', { phoneNumber, orderRef });
      if (ok && data.success) {
        return {
          success: true,
          message: `Payment request sent to ${phoneNumber}. Check your phone and enter your M-Pesa PIN.`,
          checkoutRequestId: data.checkoutRequestId,
        };
      }
      return { success: false, message: data.error || 'Failed to start M-Pesa payment' };
    } catch (error) {
      console.error('M-Pesa STK Push error:', error);
      return { success: false, message: 'Payment service unavailable. Please try again later.' };
    }
  },

  /** Read the state of one of the customer's own payments. */
  checkPaymentStatus: async (checkoutRequestId) => {
    try {
      const { ok, data } = await callFunction('mpesa-check-status', { checkoutRequestId });
      return ok ? data : { success: false, message: data.error };
    } catch (error) {
      console.error('Error checking payment status:', error);
      return { success: false, message: error.message };
    }
  },
};

/**
 * Create the order on the server. Prices come from the database.
 * Returns { orderId, orderRef, total } or throws an Error with a readable message.
 */
export async function placeOrder(cart, { name, phone, address }) {
  const items = cart.map(item => ({ product_id: item.id, quantity: item.quantity }));
  const { data, error } = await supabase.rpc('place_order', {
    p_items: items,
    p_name: name,
    p_phone: phone,
    p_address: address,
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('Could not create your order');
  return { orderId: row.order_id, orderRef: row.order_ref, total: Number(row.total_amount) };
}

/** Read an order's payment state (customers can read only their own orders). */
export async function getOrderPaymentStatus(orderRef) {
  const { data, error } = await supabase
    .from('orders')
    .select('payment_status')
    .eq('order_ref', orderRef)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.payment_status ?? null;
}

/** Ask the server to send an order message (email and SMS). Never blocks checkout. */
export async function notifyOrder(orderRef, event) {
  try {
    await callFunction('notify-order', { orderRef, event });
  } catch (error) {
    console.error('Notification not sent:', error);
  }
}

/** Validate a Kenyan mobile number such as 0712345678 or +254712345678. */
export const validatePhoneNumber = (phone) => /^(\+?254|0)[17]\d{8}$/.test(String(phone).replace(/[\s-]/g, ''));

/** Format currency for display */
export const formatCurrency = (amount) => `Ksh ${Math.round(amount).toLocaleString()}`;

export default {
  MpesaService,
  placeOrder,
  notifyOrder,
  getOrderPaymentStatus,
  validatePhoneNumber,
  formatCurrency,
};
