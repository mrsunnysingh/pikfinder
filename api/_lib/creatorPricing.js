// One-time Creator Pro orders, in paise. Use the server clock for both quotes and orders.
const start = Date.parse('2027-01-01T00:00:00+05:30');
const end = Date.parse('2027-01-08T00:00:00+05:30');

export function creatorPricing(now = Date.now()) {
  const sale = now >= start && now < end;
  return {
    sale, monthly: sale ? 9900 : 19900, yearly: sale ? 99900 : 199000,
    refreshIn: now < start ? start - now : sale ? end - now : null,
  };
}

export function priceFor(plan, currency, now = Date.now()) {
  const rates = creatorPricing(now);
  const yearly = plan === 'creator-pro-yearly';
  if (!yearly && plan !== 'creator-pro-monthly') return null;
  if (currency === 'USD') return {amount: yearly ? 3900 : 400, currency};
  if (currency !== 'INR') return null;
  return {amount: yearly ? rates.yearly : rates.monthly, currency};
}
