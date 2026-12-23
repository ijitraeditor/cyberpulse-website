# PayPal setup (for the organizer)

The website takes card and PayPal payments through Futuregen Research Foundation's PayPal Business account, in US dollars. Payers in India can't pay an India-registered PayPal account, so the form also offers **bank transfer**. You confirm those payments by hand in Admin → Registrations.

You will set PayPal up twice: once in **sandbox** (test money) and once in **live** (real money).

## 1. Create the REST app

1. Sign in at <https://developer.paypal.com> with the Futuregen PayPal Business login.
2. Open **Apps & Credentials**. At the top, choose **Sandbox**.
3. Click **Create App**, name it `CyberPulse website`, choose **Merchant**, and create it.
4. On the app page you'll see a **Client ID** and a **Secret**.

Repeat these steps with **Live** selected when you are ready to take real payments.

## 2. Where the Client ID and Secret go

| Where | How |
|---|---|
| Your computer | Add the values to the `.env` file in the project folder. Never commit this file. |
| Hostinger | hPanel → your Node.js site → **Environment variables** |

Set these variables:

```
PAYPAL_ENV=sandbox
PAYPAL_CLIENT_ID=<Client ID>
PAYPAL_CLIENT_SECRET=<Secret>
NEXT_PUBLIC_PAYPAL_CLIENT_ID=<the same Client ID>
PAYPAL_WEBHOOK_ID=<from step 3>
```

**Keep the Secret private.** Don't paste it into chat, email, git or a screenshot. Only the Client ID is safe to share.

## 3. Add the webhook

PayPal uses the webhook to tell the site about payments that complete late, refunds, and declined payments.

1. On the same app page, scroll to **Webhooks** → **Add Webhook**.
2. Enter the URL `https://cypulse.org/api/paypal/webhook`. On staging, use the staging domain instead.
3. Tick these 4 events:
   - **Checkout order approved** (finishes a payment when the payer's browser closed too early)
   - **Payment capture completed**
   - **Payment capture denied**
   - **Payment capture refunded**
4. Save. PayPal shows a **Webhook ID**. Put it in `PAYPAL_WEBHOOK_ID`.

## 4. Test with sandbox buyers

1. In developer.paypal.com, open **Testing Tools → Sandbox Accounts**. PayPal creates a Personal (buyer) account for you. Click it to see its email and password.
2. On the staging site, register and click the PayPal button. Log in as the sandbox buyer and pay.
3. Check three things:
   - You land on "You're registered".
   - The receipt email arrives.
   - Admin → Registrations shows the registration as **Paid**.
4. Refund the payment from the sandbox **business** account (sandbox.paypal.com). Within a minute the registration changes to **Refunded**.

## 5. Go live

1. Create the **Live** app (step 1) and its webhook (step 3) on the production domain.
2. On the production server, change these variables to the live values:
   - `PAYPAL_ENV=live`
   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_CLIENT_SECRET`
   - `NEXT_PUBLIC_PAYPAL_CLIENT_ID`
   - `PAYPAL_WEBHOOK_ID`
3. **Rebuild and restart the site.** `NEXT_PUBLIC_PAYPAL_CLIENT_ID` is built into the page, so changing it has no effect until you rebuild.
4. Make one small real payment, then refund it from PayPal.

## Refunds

- **PayPal payments:** refund them in PayPal. The site updates itself through the webhook.
- **Bank transfers:** send the money back from the bank. Then, in Admin → Registrations → the registration, enter the total refunded under **Record refund**.
