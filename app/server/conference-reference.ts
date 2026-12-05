// Internal PPPSK event references only, not identity document numbers.
export const conferenceReferencePattern='PPPSK-CONF-20[0-9]{2}-[0-9]{1,6}';
export function validConferenceReference(value:string){return value===''||new RegExp('^'+conferenceReferencePattern+'$').test(value);}
