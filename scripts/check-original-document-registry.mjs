import assert from 'node:assert/strict';
import {originalDocumentRegistry} from '../app/server/original-document-registry.mjs';
const m=originalDocumentRegistry();assert.equal(m.size,104);const rows=[...m.values()];for(const [status,n] of [['matched',74],['review_required',1],['member_match_required',26],['not_for_release',3]])assert.equal(rows.filter(x=>x.status===status).length,n);assert.equal(m.has('0'.repeat(64)),false);console.log('Verified original document allowlist: 104 unique full SHA-256 checksums.');
