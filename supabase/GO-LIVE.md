# M-Pesa go-live (Buy Goods till 5695208, Kitchenwish Households)

Nothing here goes in chat, in git or in the frontend. Secrets only through `npx supabase secrets set --env-file`.

## 1. What Safaricom needs from the till owner
- Business registration certificate and the till owner's ID
- The Buy Goods till number (5695208) and the till's registered phone/email
- A Daraja account on developer.safaricom.co.ke (the till's manager creates it)
- Live HTTPS callback URL: `https://obhfdskxzxduvrlwsyyy.supabase.co/functions/v1/mpesa-callback`
- Go-live request on the Daraja portal for "Lipa na M-Pesa Online" (STK Push), choosing Buy Goods

## 2. What Safaricom sends back
Production consumer key and secret, the **store/head-office shortcode** used as BusinessShortCode (this is NOT the till number), and the production passkey.

## 3. Settings to change (a temporary `mpesa.env`, deleted right after)
```
MPESA_BASE_URL=https://api.safaricom.co.ke
MPESA_CONSUMER_KEY=...
MPESA_CONSUMER_SECRET=...
MPESA_SHORTCODE=<store/head-office shortcode from Safaricom>
MPESA_PASSKEY=...
MPESA_PARTY_B=5695208
MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline
```
Then: `npx supabase secrets set --env-file mpesa.env --project-ref obhfdskxzxduvrlwsyyy`, delete the file, and redeploy `mpesa-SDK-push`.

## 4. First live test
Order something for KSh 1 to 10 and pay it from a real phone. Check: the prompt shows "Kitchenwish Households", the order turns paid, the paid email arrives, and the money appears in the till.

## 5. Going back to sandbox
Remove `MPESA_PARTY_B` and `MPESA_TRANSACTION_TYPE` and restore the sandbox values.
