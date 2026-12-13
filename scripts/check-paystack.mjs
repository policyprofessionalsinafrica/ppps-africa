// Preserve the existing CI entry point while guarding the manual invoice flow.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const checkout=readFileSync('app/api/membership/checkout/route.ts','utf8');
assert.match(checkout,/confirmMemberInvoice\(session,plan.tier\)/);
assert.doesNotMatch(checkout,/verifyCheckout|initializeCheckout/);
assert.equal(existsSync('app/api/membership/paystack-webhook/route.ts'),false);
