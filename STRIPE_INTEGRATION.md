# Stripe Payment Integration Documentation

## Overview

This document describes the Stripe payment integration using Supabase Edge Functions for the GARMENTio GPT application.

## Architecture

The integration consists of three main components:

### 1. Supabase Edge Functions

Located in the `supabase/` directory:

- **`create-checkout-session/`** - Creates Stripe checkout sessions for subscription purchases
- **`create-customer-portal-session/`** - Creates customer portal sessions for subscription management
- **`stripe-webhook/`** - Handles Stripe webhook events for subscription lifecycle management

### 2. Frontend API Service

Located in `src/services/api.js`, the following functions are available:

#### Payment Functions

- **`createCheckoutSession(planId, billingCycle)`**

  - Creates a Stripe checkout session for a subscription plan
  - Parameters:
    - `planId`: The ID of the subscription plan
    - `billingCycle`: Either 'monthly' or 'yearly'
  - Returns: `{ success, data, url }` where `url` is the Stripe checkout URL

- **`createCustomerPortalSession(customerId, returnUrl)`**

  - Creates a customer portal session for managing subscriptions
  - Parameters:
    - `customerId`: The Stripe customer ID
    - `returnUrl`: URL to return to after portal session (optional)
  - Returns: `{ success, url }` where `url` is the customer portal URL

- **`getSubscriptionPlans()`**

  - Fetches all available subscription plans from the database
  - Returns: `{ success, data }` where `data` is an array of plan objects

- **`cancelSubscription(subscriptionId)`**

  - Initiates subscription cancellation by redirecting to customer portal
  - Parameters:
    - `subscriptionId`: The Stripe subscription ID
  - Returns: `{ success, url }` for portal redirection

- **`getSubscriptionDetails(userId)`**
  - Fetches detailed subscription information including plan details
  - Parameters:
    - `userId`: The user's ID
  - Returns: `{ success, data, hasActiveSubscription }`

## Database Schema

### Required Tables

#### `plans` table

```sql
- id (uuid, primary key)
- name (text)
- description (text)
- price_monthly (numeric)
- price_yearly (numeric)
- stripe_price_monthly (text) - Stripe Price ID for monthly billing
- stripe_price_yearly (text) - Stripe Price ID for yearly billing
- features (jsonb)
- created_at (timestamp)
```

#### `subscriptions` table

```sql
- id (uuid, primary key)
- user_id (uuid, foreign key to users)
- plan_id (uuid, foreign key to plans)
- stripe_subscription_id (text)
- stripe_customer_id (text)
- status (text) - active, canceled, past_due, etc.
- current_period_end (timestamp)
- cancel_at (timestamp, nullable)
- created_at (timestamp)
- updated_at (timestamp)
```

#### `users` table (additional fields)

No additional fields required for Stripe integration.

## Environment Variables

### Supabase Edge Functions

The following environment variables must be configured in Supabase:

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SIGNING_SECRET=whsec_...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SITE_URL=https://your-site.com
```

### Frontend Application

Configure in your `.env` file:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_API_BASE_URL=http://localhost:3000
```

## Deployment

### Deploy Edge Functions to Supabase

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Deploy all functions
supabase functions deploy create-checkout-session
supabase functions deploy create-customer-portal-session
supabase functions deploy stripe-webhook

# Set environment secrets
supabase secrets set STRIPE_SECRET_KEY=sk_test_...
supabase secrets set STRIPE_WEBHOOK_SIGNING_SECRET=whsec_...
supabase secrets set SITE_URL=https://your-site.com
```

### Configure Stripe Webhook

1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-project.supabase.co/functions/v1/stripe-webhook`
3. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
4. Copy the webhook signing secret and add it to Supabase secrets

## Usage Examples

### Creating a Checkout Session

```javascript
import { createCheckoutSession } from "./services/api";

const handleSubscribe = async (planId) => {
  const result = await createCheckoutSession(planId, "monthly");

  if (result.success) {
    // Redirect to Stripe checkout
    window.location.href = result.url;
  } else {
    console.error("Failed to create checkout session:", result.message);
  }
};
```

### Opening Customer Portal

```javascript
import { createCustomerPortalSession } from "./services/api";

const handleManageSubscription = async (customerId) => {
  const result = await createCustomerPortalSession(
    customerId,
    window.location.href
  );

  if (result.success) {
    // Redirect to customer portal
    window.location.href = result.url;
  } else {
    console.error("Failed to open customer portal:", result.message);
  }
};
```

### Fetching Subscription Plans

```javascript
import { getSubscriptionPlans } from "./services/api";

const loadPlans = async () => {
  const result = await getSubscriptionPlans();

  if (result.success) {
    setPlans(result.data);
  } else {
    console.error("Failed to load plans:", result.message);
  }
};
```

### Checking User Subscription

```javascript
import { getUserSubscription } from "./services/api";

const checkSubscription = async (userId) => {
  const result = await getUserSubscription(userId);

  if (result.success && result.hasActiveSubscription) {
    console.log("User has active subscription:", result.planDetails);
  }
};
```

## Webhook Event Handling

The `stripe-webhook` edge function handles the following events:

### `checkout.session.completed`

- Logged for tracking purposes
- Subscription creation is handled by `customer.subscription.created`

### `customer.subscription.created` / `customer.subscription.updated`

- Cancels any existing subscriptions for the user
- Creates/updates subscription record in database
- Handles subscription cancellation scheduling

### `invoice.payment_succeeded`

- Updates subscription record with new period end date
- Ensures subscription status is current

### `customer.subscription.deleted`

- Removes subscription record from database

## Security Considerations

1. **Authentication**: All edge functions verify user authentication via Supabase Auth
2. **Webhook Verification**: Stripe webhook signatures are verified before processing
3. **Service Role Key**: Used only in edge functions, never exposed to frontend
4. **CORS**: Configured to allow requests from your frontend domain
5. **Customer Validation**: Ensures users can only manage their own subscriptions

## Testing

### Test Mode

1. Use Stripe test mode API keys
2. Use test card numbers from [Stripe Testing](https://stripe.com/docs/testing)
3. Test webhook events using Stripe CLI:

```bash
stripe listen --forward-to https://your-project.supabase.co/functions/v1/stripe-webhook
```

### Common Test Cards

- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Requires authentication: `4000 0025 0000 3155`

## Troubleshooting

### Checkout Session Creation Fails

- Verify Stripe API keys are correct
- Check that plan has valid `stripe_price_monthly` or `stripe_price_yearly`
- Ensure user is authenticated

### Webhook Events Not Processing

- Verify webhook signing secret is correct
- Check Supabase function logs: `supabase functions logs stripe-webhook`
- Ensure webhook endpoint is publicly accessible
- Verify selected events in Stripe dashboard

### Subscription Not Updating

- Check webhook is receiving events
- Verify database permissions for service role
- Check for errors in edge function logs
- Ensure metadata is correctly set on subscription

## Support

For issues related to:

- **Stripe**: Check [Stripe Documentation](https://stripe.com/docs)
- **Supabase**: Check [Supabase Documentation](https://supabase.com/docs)
- **Edge Functions**: Check [Supabase Edge Functions Guide](https://supabase.com/docs/guides/functions)
