import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3100';
const endpoint=base+'/api/auth/registration';
for(const [origin,body,status] of [
 ['https://example.invalid',{action:'signup'},403],
 [base,{action:'signup',email:'invalid'},400],
 [base,{action:'signup',email:'test@example.invalid',password:'short',confirm:'short',adult:'yes'},400],
 [base,{action:'verify',email:'test@example.invalid',code:'abc'},400]
]){
 const response=await fetch(endpoint,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal(response.status,status);
 const result=await response.json();assert.equal(result.ok,false);assert.equal(typeof result.message,'string');
}
console.log('Registration API responds with explicit validation and origin errors without submitting real accounts.');
