import assert from 'node:assert/strict';
import {dateRange,feeText,quarterLabel,groupByQuarter,matchesMode} from '../app/academy/training-calendar/calendar-format.ts';
// Expected strings are copied from the published calendar.
assert.equal(dateRange('2026-12-07','2026-12-18'),'7 Dec – 18 Dec 2026');
assert.equal(dateRange('2027-10-25','2027-11-05'),'25 Oct 2027 – 5 Nov 2027');
assert.equal(dateRange('2027-09-13','2027-09-17'),'13 Sept – 17 Sept 2027');
assert.equal(dateRange('2027-12-20','2027-12-22'),'20 Dec – 22 Dec 2027');
assert.equal(feeText(195000,1500),'From Ksh 195,000 / US$1,500');
assert.equal(feeText(30000,230),'From Ksh 30,000 / US$230');
assert.equal(feeText(null,null),'Contact us');
assert.equal(quarterLabel('2026-Q4'),'Q4 2026 · Oct – Dec');assert.equal(quarterLabel('2027-Q1'),'Q1 2027 · Jan – Mar');assert.equal(quarterLabel('2027-Q3'),'Q3 2027 · Jul – Sep');
const r=(t,a,b,mode)=>({title:t,slug:null,pillar:'',mode,starts_on:a,ends_on:b,venue:'x',fee_kes:1,fee_usd:1});
const g=groupByQuarter([r('B','2027-01-25','2027-01-29','Physical Training'),r('A','2026-12-14','2026-12-18','Physical Training'),r('C','2026-12-07','2026-12-18','Residential Executive Programme'),r('D','2027-03-08','2027-03-10','Physical Training'),r('E','2027-04-12','2027-04-16','Virtual')]);
assert.deepEqual(g.map(x=>x.label),['Q4 2026 · Oct – Dec','Q1 2027 · Jan – Mar','Q2 2027 · Apr – Jun']);
assert.deepEqual(g[0].rows.map(x=>x.title),['C','A']);assert.deepEqual(g[1].rows.map(x=>x.title),['B','D']);
assert.equal(matchesMode('Residential Executive Programme','residential'),true);assert.equal(matchesMode('Physical Training','residential'),false);assert.equal(matchesMode('Virtual','all'),true);
console.log('Training calendar dates, fees, quarters and filters verified.');
