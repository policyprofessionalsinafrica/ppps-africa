export const categories=['cv','academic','other'];
export function validCategory(value){return categories.includes(value);}
const marker={cv:'__ppps_cv__',academic:'__ppps_academic__',other:'__ppps_other__'};
export function documentFileName(name,category){
 if(!validCategory(category))throw new Error('Invalid document category');
 const prefix=marker[category],safe=name.replace(/\.pdf$/i,'').replace(/[^A-Za-z0-9._-]/g,'_').slice(0,100-prefix.length)||'document';
 return prefix+safe+'.pdf';
}
export function classifyDocument(key){
 const original=key.slice(65);
 for(const category of categories){if(original.startsWith(marker[category]))return {category,name:original.slice(marker[category].length)};}
 return {category:'other',name:original};
}
