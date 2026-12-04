import type {IconName} from '../coreui-icon';
export type AdminPage={path:string;group:string;title:string;icon:IconName;description:string;filters?:string[];search?:boolean;action?:string};
export const adminPages:AdminPage[]=[
  {
    "path": "/admin",
    "group": "GENERAL",
    "title": "Overview",
    "icon": "research",
    "description": "Manage the Society’s membership, programmes and administrative operations."
  },
  {
    "path": "/admin/members/pending",
    "group": "MEMBERSHIP",
    "title": "Verification Queue",
    "icon": "check",
    "description": "Review membership applications and supporting documentation.",
    "filters": [
      "All",
      "Pending",
      "Approved",
      "Rejected"
    ],
    "action": "Review application",
    "search": true
  },
  {
    "path": "/admin/members",
    "group": "MEMBERSHIP",
    "title": "All Members",
    "icon": "people",
    "description": "Manage the membership directory and member status.",
    "filters": [
      "All",
      "Active",
      "Pending",
      "Inactive"
    ],
    "search": true,
    "action": "Add member"
  },
  {
    "path": "/admin/members/invoices",
    "group": "MEMBERSHIP",
    "title": "Member Invoices",
    "icon": "research",
    "description": "Review membership invoices and payment status.",
    "filters": [
      "All",
      "Issued",
      "Draft"
    ],
    "search": true,
    "action": "Create invoice"
  },
  {
    "path": "/admin/nominations",
    "group": "NOMINATIONS",
    "title": "Honorary Nominations",
    "icon": "star",
    "description": "Review honorary membership nominations.",
    "filters": [
      "All"
    ]
  },
  {
    "path": "/admin/payments",
    "group": "PAYMENTS",
    "title": "All Invoices & Receipts",
    "icon": "research",
    "description": "View and manage invoices and receipts.",
    "filters": [
      "All",
      "Issued",
      "Draft"
    ],
    "search": true,
    "action": "Create invoice"
  },
  {
    "path": "/admin/refunds",
    "group": "PAYMENTS",
    "title": "Refunds",
    "icon": "arrow",
    "description": "Review and manage refund requests.",
    "filters": [
      "All"
    ]
  },
  {
    "path": "/admin/certificates",
    "group": "ADMIN ONLY",
    "title": "Certificates",
    "icon": "education",
    "description": "Manage certificate templates and issued certificates.",
    "filters": [
      "All",
      "Membership",
      "Academy"
    ],
    "action": "Generate certificate"
  },
  {
    "path": "/admin/users",
    "group": "ADMIN ONLY",
    "title": "User Management",
    "icon": "user",
    "description": "Manage user accounts and administrative permissions.",
    "search": true,
    "action": "Add user"
  },
  {
    "path": "/admin/member-support",
    "group": "ADMIN ONLY",
    "title": "Member Support",
    "icon": "mail",
    "description": "Review and respond to membership support requests.",
    "search": true
  },
  {
    "path": "/admin/member-invoicing",
    "group": "ADMIN ONLY",
    "title": "Member Invoicing",
    "icon": "research",
    "description": "Manage membership billing operations.",
    "search": true,
    "action": "Create invoice"
  },
  {
    "path": "/admin/conference",
    "group": "MODULES",
    "title": "Conference",
    "icon": "people",
    "description": "Manage conference information and participation workflows.",
    "filters": [
      "All"
    ],
    "action": "Manage conference"
  },
  {
    "path": "/admin/innovation",
    "group": "MODULES",
    "title": "Innovation",
    "icon": "star",
    "description": "Manage innovation submissions and evaluation workflows.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/academy",
    "group": "MODULES",
    "title": "Academy",
    "icon": "education",
    "description": "Manage training programmes and learning operations.",
    "filters": [
      "All"
    ],
    "action": "Add programme"
  },
  {
    "path": "/admin/events",
    "group": "MODULES",
    "title": "Events",
    "icon": "people",
    "description": "Manage events and registration workflows.",
    "filters": [
      "All"
    ],
    "search": true,
    "action": "Create event"
  },
  {
    "path": "/admin/campaigns",
    "group": "MODULES",
    "title": "Campaigns",
    "icon": "advocacy",
    "description": "Manage communications and campaign activities.",
    "filters": [
      "All"
    ],
    "search": true,
    "action": "Create campaign"
  },
  {
    "path": "/admin/conference/submissions",
    "group": "MODULES",
    "title": "Submissions",
    "icon": "research",
    "description": "Review conference paper submissions.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/editorial",
    "group": "MODULES",
    "title": "Editorial",
    "icon": "education",
    "description": "Manage journal and editorial workflows.",
    "filters": [
      "All"
    ],
    "search": true
  }
];
export const adminGroups=['GENERAL','MEMBERSHIP','NOMINATIONS','PAYMENTS','ADMIN ONLY','MODULES'];
export const quickLinks=['/admin/members/pending','/admin/members','/admin/members/invoices','/admin/nominations','/admin/refunds','/admin/events','/admin/campaigns','/admin/conference/submissions'];
export const modules=['/admin','/admin/conference','/admin/innovation','/admin/academy','/admin/events','/admin/campaigns','/admin/conference/submissions','/editorial'];
