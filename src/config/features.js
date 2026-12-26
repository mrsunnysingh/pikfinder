// One-time Creator Pro checkout. Server requires live credentials.
export const PAYMENTS_ENABLED = true;
// Waitlist replaces checkout while payments are off.
export const WAITLIST_ENABLED = false;

// Gate the exclusive Studio templates behind Creator Pro. Kept OFF while we grow
// traffic - everything is free so the Studio stays a strong acquisition hook.
// Flip to true once there's enough traffic/users to monetise.
export const STUDIO_PREMIUM_GATING = false;

// Founding-member offer shown on the pricing/waitlist UI.
export const FOUNDING = {
  priceLabel: '₹499/year',
  seats: 100,
};
