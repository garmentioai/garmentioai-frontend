# Pricing Page Stripe Integration

## Overview

The PricingPage has been fully integrated with Stripe payment functionality, allowing users to view available subscription plans and subscribe directly from the pricing page.

## Features Implemented

### 1. Dynamic Plan Loading

**Real-time Plan Fetching:**
- Fetches all available plans from the database on page load
- Displays plans in a responsive grid layout (1-3 columns)
- Shows loading spinner while fetching data
- Fallback to default pricing if no plans are available

### 2. Billing Cycle Toggle

**Monthly/Yearly Switching:**
- Toggle button to switch between monthly and yearly billing
- "Save 20%" badge on yearly option
- Dynamic price updates based on selected cycle
- Smooth transitions between states

### 3. Plan Display

**Each Plan Card Shows:**
- Plan name and description
- Dynamic pricing based on billing cycle
- Feature list with checkmarks
- "Subscribe Now" button
- 7-day money-back guarantee badge
- "POPULAR" badge on middle plan (index 1)
- Hover effects and animations

### 4. Authentication Check

**User Verification:**
- Checks if user is logged in before subscribing
- Redirects to login page if not authenticated
- Shows error message before redirect
- 2-second delay for user to read message

### 5. Checkout Flow

**Stripe Integration:**
- Creates checkout session with selected plan and billing cycle
- Redirects to Stripe hosted checkout page
- Handles errors gracefully with user-friendly messages
- Loading states during checkout creation

## State Management

Added the following state variables:

```typescript
const [plans, setPlans] = useState<any[]>([]);
const [loadingPlans, setLoadingPlans] = useState(true);
const [loadingCheckout, setLoadingCheckout] = useState(false);
const [selectedBillingCycle, setSelectedBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
```

## API Integration Functions

### `loadPlans()`
- Fetches all subscription plans from database
- Runs on component mount
- Updates `plans` state with fetched data
- Handles errors silently (logs to console)

### `handleSubscribe(planId: string)`
- Validates user authentication
- Creates Stripe checkout session
- Uses selected billing cycle
- Redirects to Stripe checkout
- Shows error messages if creation fails

## UI Components

### Loading State
- Centered spinner animation
- Shows while plans are being fetched
- Prevents layout shift

### Billing Cycle Toggle
- Two-button toggle switch
- Active state with white background and shadow
- Inactive state with gray text
- "Save 20%" badge on yearly option

### Plan Cards
- Responsive grid layout
- Middle plan (index 1) highlighted with:
  - Primary color border
  - Larger scale on desktop (105%)
  - "POPULAR" badge
- Hover effects:
  - Shadow increase
  - Scale up (102%)
- Dynamic content:
  - Plan name from database
  - Description or fallback text
  - Features from database or default FEATURES array
  - Price based on billing cycle

### Error Messages
- Animated slide-down banner
- Color-coded (red for errors, green for success)
- Icon indicator (AlertCircle or Check)
- Auto-dismisses after redirect

### Fallback UI
- Shows if no plans are loaded from database
- Single card with default pricing ($20/month)
- Uses FEATURES constant for feature list
- "Subscribe Now" navigates to /chat

## User Flow

### Subscribing to a Plan

1. User visits Pricing page
2. System loads available plans from database
3. Plans display in responsive grid
4. User toggles between Monthly/Yearly billing (optional)
5. User clicks "Subscribe Now" on desired plan
6. System checks if user is authenticated
   - If not: Shows error, redirects to login after 2 seconds
   - If yes: Creates Stripe checkout session
7. User is redirected to Stripe checkout page
8. After successful payment, webhook updates database
9. User returns to app with active subscription

## Styling

### Design System
- Consistent with existing brand colors
- Uses CSS variable: `var(--brand-primary)` (#FF5A4E)
- Tailwind CSS for responsive design
- Smooth transitions and animations

### Responsive Layout
- Mobile: 1 column
- Tablet: 2 columns
- Desktop: 3 columns
- Middle plan scales up on desktop for emphasis

### Animations
- Slide-down for message banner
- Hover scale on plan cards
- Button press animations
- Loading spinner rotation

## Dependencies

### API Functions (from `src/services/api.js`)
- `getSubscriptionPlans()` - Fetches all plans
- `createCheckoutSession(planId, billingCycle)` - Creates checkout

### Context
- `useAuth()` - Gets current user state
- `useNavigate()` - React Router navigation

### Icons (from `lucide-react`)
- `Check` - Feature checkmarks
- `Sparkles` - Page header icon
- `Shield` - Money-back guarantee
- `AlertCircle` - Error messages

## Error Handling

### Authentication Errors
- User-friendly message: "Please sign in to subscribe"
- Automatic redirect to login page
- 2-second delay for message visibility

### Checkout Creation Errors
- Displays error message from API
- Fallback message: "Failed to create checkout session"
- Keeps user on pricing page
- Loading state removed after error

### Plan Loading Errors
- Silent error handling (console log only)
- Shows fallback pricing UI
- User can still attempt to subscribe

## Testing Checklist

- [ ] Load pricing page and verify plans display
- [ ] Toggle between monthly and yearly billing
- [ ] Verify prices update correctly
- [ ] Click subscribe without being logged in
- [ ] Verify redirect to login page
- [ ] Log in and return to pricing page
- [ ] Click subscribe and verify Stripe checkout opens
- [ ] Complete test payment with test card
- [ ] Verify subscription appears in settings
- [ ] Test with 0 plans in database (fallback UI)
- [ ] Test with 1 plan in database
- [ ] Test with 3+ plans in database
- [ ] Verify responsive design on mobile
- [ ] Verify responsive design on tablet
- [ ] Verify responsive design on desktop
- [ ] Test error states (network failures)
- [ ] Test loading states

## Future Enhancements

1. **Plan Comparison** - Highlight differences between plans
2. **FAQ Section** - Uncomment and populate FAQ data
3. **Testimonials** - Add customer testimonials
4. **Free Trial** - Add trial period option
5. **Promo Codes** - Input field for discount codes
6. **Plan Recommendations** - AI-suggested plan based on user needs
7. **Annual Savings Calculator** - Show exact savings amount
8. **Feature Tooltips** - Explain features on hover
9. **Video Demo** - Embedded demo of premium features
10. **Live Chat Support** - Help users choose the right plan

## Notes

- All prices are fetched from database, not hardcoded
- Billing cycle affects which Stripe Price ID is used
- Middle plan (index 1) is automatically marked as "POPULAR"
- Feature list falls back to FEATURES constant if not in database
- User must be authenticated to subscribe
- Checkout session creation is handled by Supabase edge function
- Return URL ensures users come back to correct page after payment
- Loading states prevent duplicate submissions
- Error messages are user-friendly, not technical
- The TypeScript error about api.js is expected (it's a .js file)
