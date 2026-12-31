import assert from 'node:assert/strict';
import {creatorPricing,priceFor} from '../api/_lib/creatorPricing.js';
for(const [iso,monthly,yearly] of [
  ['2026-12-31T18:29:59.999Z',19900,199000],
  ['2026-12-31T18:30:00Z',9900,99900],
  ['2027-01-07T18:29:59.999Z',9900,99900],
  ['2027-01-07T18:30:00Z',19900,199000]
]){
  const now=Date.parse(iso);
  assert.equal(creatorPricing(now).sale,monthly===9900);
  assert.equal(priceFor('creator-pro-monthly','INR',now).amount,monthly);
  assert.equal(priceFor('creator-pro-yearly','INR',now).amount,yearly);
  assert.equal(priceFor('creator-pro-monthly','USD',now).amount,400);
}
assert.equal(priceFor('unknown','INR'),null);
