import type {PreviewField} from './certificate-preview-layout';
export function renderCertificateDraft(member:{full_name:string;membership_tier:string|null;membership_number:string|null},graduateLayout?:PreviewField[]):Promise<Buffer>;
