# Orders and M-Pesa payments

## How an order works

1. The customer signs in (guest checkout is not allowed) and fills in delivery details.
2. The browser calls the database function `place_order` with product ids and quantities only. The function reads prices from `products`, checks stock, and creates the order and its items. Total = sum of price x quantity, whole shillings, delivery free.
3. The browser calls the `mpesa-SDK-push` Edge Function with the order reference and phone number, signed in with the customer's token. The function reads the amount from the order itself.
4. Safaricom calls `mpesa-callback`. On success it runs `confirm_order_payment`: marks the order paid, status `processing`, and **takes stock**. On failure or cancellation it runs `fail_order_payment`.
5. The checkout page watches the order's `payment_status` and only clears the cart once it is `paid`.

### Orders flagged for staff (`needs_review`)
An order is flagged, with a note shown in the admin Orders tab, when:
- the customer paid but fewer items were in stock than ordered (stock never goes below 0),
- a product was deleted in the meantime,
- payment arrived for an order that was already cancelled,
- M-Pesa reported a smaller amount than the total (the order is **not** marked paid).
Staff click "Mark as handled" once dealt with.

## Secrets (never in `.env` or the repo)

```
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set MPESA_CONSUMER_KEY=... MPESA_CONSUMER_SECRET=... MPESA_SHORTCODE=... MPESA_PASSKEY=...
npx supabase secrets set MPESA_CALLBACK_SECRET=<long random string>
npx supabase secrets set MPESA_CALLBACK_URL="https://<project-ref>.supabase.co/functions/v1/mpesa-callback?secret=<the same random string>"
```
`MPESA_BASE_URL` defaults to the Safaricom sandbox. Set it to `https://api.safaricom.co.ke` only when going live with live credentials.

## Deploy

```
npx supabase functions deploy mpesa-SDK-push
npx supabase functions deploy mpesa-check-status
npx supabase functions deploy mpesa-callback
```
`supabase/config.toml` turns off the platform JWT check for these three on purpose: the push and status functions verify the signed-in customer in code, and Safaricom's callback sends no login (it is protected by the secret in its URL).

## Known limits
- The products `discount` column is stored but not applied anywhere in the shop, so it is not applied to order totals either.
- A customer who abandons checkout after step 2 leaves a pending, unpaid order. Staff can set it to cancelled.
- If Safaricom's callback never arrives, the order stays pending. A later step can add a status query to Safaricom to reconcile these.
