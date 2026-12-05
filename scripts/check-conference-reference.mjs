import assert from 'node:assert/strict';
import {validConferenceReference} from '../app/server/conference-reference.ts';
assert.ok(validConferenceReference(''));
assert.ok(validConferenceReference('PPPSK-CONF-2026-0012'));
assert.equal(validConferenceReference('12345678'),false);
assert.equal(validConferenceReference('PPPSK-CONF-2026-12345678'),false);
assert.equal(validConferenceReference('passport123'),false);
assert.equal(validConferenceReference('PPPSK-CONF-2026-1x'),false);
console.log('Internal conference reference validation passed.');
