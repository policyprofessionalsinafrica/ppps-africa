import assert from 'node:assert/strict';
import {loginDestination,signInHref} from '../app/server/plan-confirmation.ts';
import {nextStep} from '../app/account/next-step.ts';
// Sign-in returns visitors to where they were going, but only to allow-listed pages.
for(const ok of ['/account/request?type=conference_interest','/account/request?type=membership_interest','/conference-register?role=author','/plans','/events'])assert.equal(loginDestination(ok),ok,ok);
for(const bad of ['https://evil.invalid','//evil.invalid','/admin','/account/request?type=x','/conference-register?role=author&x=1','/plans/../admin','javascript:alert(1)',undefined,null,42])assert.equal(loginDestination(bad),'/account',String(bad));
assert.equal(loginDestination('plan:student'),'/plans/confirm?plan=student');
assert.equal(signInHref('/conference-register?role=judge'),'/login?next='+encodeURIComponent('/conference-register?role=judge'));
assert.equal(signInHref('/admin'),'/login');
// Dashboard next step for every membership state.
const paths={plans:'/plans',confirm:'/plans/confirm?plan=graduate',application:'/register'};const today='2026-12-06';
const m=(legacy_status,extra={})=>({membership_tier:'Graduate Member',membership_number:null,legacy_status,archived_at:null,...extra});
assert.equal(nextStep(null,null,false,paths,today).href,'/register');
assert.equal(nextStep(m('registered',{membership_tier:null}),null,false,paths,today).href,'/plans');
assert.equal(nextStep(m('plan_selected'),null,false,paths,today).href,paths.confirm);
assert.equal(nextStep(m('pending_payment'),null,true,paths,today).label,'View invoice and pay');
assert.equal(nextStep(m('pending_payment'),null,false,paths,today).label,'Confirm plan');
assert.equal(nextStep(m('pending_review'),null,false,paths,today).tone,'wait');
assert.equal(nextStep(m('pending_review'),null,false,paths,today).href,undefined);
assert.equal(nextStep(m('rejected'),null,false,paths,today).href,'/contact');
assert.equal(nextStep(m('active',{membership_number:'PPPSK-1-A-001/2026'}),'2027-10-01',false,paths,today).tone,'done');
assert.match(nextStep(m('active'),'2026-12-20',false,paths,today).title,/expires in 14 days/);
assert.equal(nextStep(m('active'),'2026-11-30',false,paths,today).title,'Renew your membership');
assert.equal(nextStep(m('expired'),null,false,paths,today).title,'Renew your membership');
assert.equal(nextStep(m('active',{archived_at:'2026-01-01'}),null,false,paths,today).href,'/contact');
console.log('Sign-in returns, redirect safety and dashboard next steps verified.');
