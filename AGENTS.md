# MedConnect Instructions

## Project Overview
MedConnect is a patient-to-doctor connection platform with an Uber-like booking flow.

## Design Principles
- **Minimal Utility**: Clean, high-trust interface using Recipe 8 from the design guidelines.
- **Micro-interactions**: Use `motion` for step transitions and active states.

## Future Scaling
- **Firebase Integration**: Currently, the app uses local state. For production, use Firebase to store `appointments` and `doctors`.
- **Payment Gateway**: The current payment screen is a mock. Integrate Stripe or PayPal on the backend for real transactions.
