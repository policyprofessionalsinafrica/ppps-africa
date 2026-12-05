// Remove only the obsolete floating label from read-only captured pages.
export function removeMigrationNotice(html){
 const separator='(?:\\s|&nbsp;|&#160;|&#xA0;|<\\/?(?:span|strong|b|small|em)\\b[^>]*>)*';
 const phrase='Migration'+separator+'preview'+separator+'(?:·|&middot;|&#183;|&#xB7;|•|&bull;)'+separator+'Transactions'+separator+'disabled';
 const exact=new RegExp('<(div|aside|p|span|small|section)\\b[^>]*>'+separator+phrase+separator+'<\\/\\1\\s*>','gi');
 return html.replace(exact,'').replace(new RegExp(phrase,'gi'),'');
}
