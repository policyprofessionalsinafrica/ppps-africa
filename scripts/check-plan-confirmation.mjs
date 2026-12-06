import assert from 'node:assert/strict';
import {planConfirmationPath,loginDestination,registrationPath,safeRegistrationNext} from '../app/server/plan-confirmation.ts';
import {removeMigrationNotice} from './remove-migration-notice.mjs';
assert.equal(planConfirmationPath('professional'),'/plans/confirm?plan=professional');
assert.equal(loginDestination('plan:professional'),'/plans/confirm?plan=professional');
assert.equal(loginDestination('plan:https://evil.invalid'),'/plans');
assert.equal(loginDestination('https://evil.invalid'),'/account');
assert.equal(removeMigrationNotice('<main>Keep me</main><div class="fixed">Migration preview · Transactions disabled</div>'),'<main>Keep me</main>');
assert.equal(removeMigrationNotice('<aside><span>Migration preview</span> &middot; <strong>Transactions disabled</strong></aside>'),'');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3100';
const plans=await fetch(base+'/plans');assert.equal(plans.status,200);assert.match(await plans.text(),/href="\/register\?plan=professional"/);
const confirm=await fetch(base+'/plans/confirm?plan=professional',{redirect:'manual'});assert.ok([302,307,308].includes(confirm.status));assert.equal(new URL(confirm.headers.get('location'),base).pathname+new URL(confirm.headers.get('location'),base).search,'/register?plan=professional');
assert.equal(registrationPath('professional'),'/register?plan=professional');assert.equal(registrationPath('https://evil.invalid'),'/register');assert.equal(safeRegistrationNext('/register?plan=professional'),true);assert.equal(safeRegistrationNext('/register?plan=professional&redirect=evil'),false);

const signup=await fetch(base+'/register?plan=professional');assert.equal(signup.status,200);const signupHtml=await signup.text();assert.match(signupHtml,/YOUR SELECTED MEMBERSHIP/);assert.match(signupHtml,/Professional Member/);assert.match(signupHtml,/Personal Information/);assert.match(signupHtml,/Change plan/);
const graduate=await fetch(base+'/register?plan=graduate');assert.equal(graduate.status,200);const graduateHtml=await graduate.text();assert.match(graduateHtml,/YOUR SELECTED MEMBERSHIP/);assert.match(graduateHtml,/Graduate Member/);assert.match(graduateHtml,/KSh 3,500/);
const direct=await fetch(base+'/register',{redirect:'manual'});assert.ok([303,307,308].includes(direct.status),'New applicants choose a plan first');assert.match(direct.headers.get('location')??'',/\/plans$/);
const invalid=await fetch(base+'/plans/confirm?plan=unknown',{redirect:'manual'});assert.ok([303,307,308].includes(invalid.status));assert.match(invalid.headers.get('location'),/\/plans$/);
console.log('Plan confirmation links, fixed amounts, safe login returns and legacy notice removal verified.');
