// PPPSK membership certificate design (HTML editor + PDF renderer share this spec).
// Coordinates are in design units on a 924 × 1308 page (A4 portrait). The artwork is the
// *blank* background (logo, script title, ornaments, seal and signatures only); every word
// below is drawn as live text. Nothing here contains signatures or member data.

export const DESIGN_ID='pppsk-html-v1';
export const PAGE={width:924,height:1308};

// Gold gradient for the MEMBERSHIP heading (left → right).
export const GOLD=[[0,'#f6d76b'],[0.28,'#f0c64c'],[0.5,'#d79a2a'],[0.6,'#c98620'],[0.78,'#e3aa31'],[1,'#efbd3f']];

// font: cinzel700 | quicksand400 | quicksand700 | poppins600
// top = top of the line box; cx = horizontal centre; lh = line-height multiple; ls = letter-spacing (units)
export const elements={
 org:       {top:331, cx:540,size:20.5,lh:1.27,font:'quicksand400',color:'#2b2b2b',ls:0.15},
 membership:{top:411, cx:540,size:64,  lh:1.15,font:'poppins600',  color:'gold',   ls:-0.5},
 certify:   {top:632, cx:540,size:22,  lh:1.2, font:'quicksand400',color:'#2f2f2f',ls:0},
 name:      {top:693, cx:548,size:48,  lh:1.2, font:'cinzel700',   color:'#0d0d0d',ls:0.3,maxWidth:700,minSize:22},
 desc:      {top:801, cx:540,size:20.5,lh:1.27,font:'quicksand400',color:'#2f2f2f',ls:0,wrap:562},
 mid:       {top:906, cx:611,size:23,  lh:1.2, font:'quicksand400',color:'#2a2a2a',ls:0,value:{size:22,font:'cinzel700',color:'#0d0d0d',ls:0.2}},
 sg:        {top:1112,cx:315,size:22.5,lh:1.2, font:'quicksand700',color:'#2a2a2a',ls:0},
 chair:     {top:1112,cx:762,size:22.5,lh:1.2, font:'quicksand700',color:'#2a2a2a',ls:0},
 chairSub:  {top:1139,cx:762,size:16.5,lh:1.27,font:'quicksand400',color:'#2f2f2f',ls:0},
 certno:    {top:1231,cx:571,size:19.5,lh:1.2, font:'quicksand400',color:'#2a2a2a',ls:0,value:{size:19.5,font:'cinzel700',color:'#0d0d0d',ls:0}},
};

// Editable wording saved with the template. Variable member values (name, Membership ID,
// Cert No.) are not saved here; they come from the issue form.
export const textKeys=['org','membership','certify','desc','midLabel','sg','chair','chairSub','certLabel'];
const multiline=new Set(['org','chairSub']);

export function tierWording(tier){
 const t=String(tier??'').trim().replace(/\s+member$/i,'');
 if(!t)return 'a Member';
 const name=t.charAt(0).toUpperCase()+t.slice(1).toLowerCase();
 return (/^[aeiou]/i.test(name)?'an ':'a ')+name+' Member';
}

export function defaultText(tier){
 return {
  org:'PUBLIC POLICY PROFESSIONALS\nSOCIETY OF KENYA - PPPSK',
  membership:'MEMBERSHIP',
  certify:'This is to certify that',
  desc:'is '+tierWording(tier)+" of the Society and subscribes to the Society's Professional Standards and Code of Conduct.",
  midLabel:'Membership ID.: ',
  sg:'Secretary General',
  chair:'Chairman,',
  chairSub:'Membership & Quality\nAssurance Committee',
  certLabel:'Cert No.: ',
 };
}

const control=/[\u0000-\u0009\u000b-\u001f\u007f]/;
export function validateDesign(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 if(value.design!==DESIGN_ID||!value.text||typeof value.text!=='object')return false;
 if(!Object.keys(value).every(k=>k==='design'||k==='text'))return false;
 const t=value.text;
 if(!Object.keys(t).every(k=>textKeys.includes(k)))return false;
 return textKeys.every(k=>{
  const v=t[k];
  if(typeof v!=='string'||v.length>(k==='desc'?320:120)||control.test(v))return false;
  if(v.includes('\n')&&(!multiline.has(k)||v.split('\n').length>3))return false;
  return true;
 });
}

export function isDesign(value){return validateDesign(value);}

// Normalise text typed in the browser editor (non-breaking spaces, stray whitespace).
export function cleanDesignText(text,tier){
 const base=defaultText(tier),out={};
 for(const k of textKeys){
  let v=typeof text?.[k]==='string'?text[k]:base[k];
  v=v.replace(/ /g,' ').replace(/\r/g,'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'');
  v=multiline.has(k)?v.split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).slice(0,3).join('\n'):v.replace(/\s+/g,' ');
  if(k!=='midLabel'&&k!=='certLabel')v=v.trim();else v=v.replace(/^\s+/,'');
  out[k]=v.slice(0,k==='desc'?320:120);
 }
 return out;
}

export function designFor(tier,text){return {design:DESIGN_ID,text:cleanDesignText(text,tier)};}
