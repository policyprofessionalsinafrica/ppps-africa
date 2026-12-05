import assert from 'node:assert/strict';
import {splitSavedName,withSavedOption,withSavedExpertise} from '../app/register/saved-details.ts';
import {documentFileName,classifyDocument,validCategory} from '../app/server/member-document-category.mjs';
assert.deepEqual(splitSavedName('Synthetic Test Applicant'),{firstName:'Synthetic',lastName:'Test Applicant'});
assert.deepEqual(withSavedOption(['One'],'Legacy'),['One','Legacy']);
assert.deepEqual(withSavedExpertise(['One'],['One','Legacy']),['One','Legacy']);
const hash='a'.repeat(64)+'-';
for(const category of ['cv','academic','other']){
 const file=documentFileName('../sample.pdf',category);
 assert.match(hash+file,/^[0-9a-f]{64}-[A-Za-z0-9._-]{1,100}\.pdf$/);
 assert.equal(classifyDocument(hash+file).category,category);
 assert.ok(classifyDocument(hash+file).name.endsWith('sample.pdf'));
}
assert.equal(classifyDocument(hash+'legacy.pdf').category,'other');
assert.equal(classifyDocument(hash+'legacy.pdf').name,'legacy.pdf');
assert.equal(validCategory('identity'),false);
assert.throws(()=>documentFileName('x.pdf','identity'));
console.log('Saved form defaults, document categories and legacy storage key compatibility passed.');
