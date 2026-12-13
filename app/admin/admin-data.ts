import type {IconName} from '../coreui-icon';
export type AdminPage={path:string;group:string;title:string;icon:IconName;description:string;filters?:string[];search?:boolean;action?:string};
export const adminPages:AdminPage[]=[
 {path:'/admin/enquiries',group:'MODULES',title:'Opportunities & Partnerships',icon:'mail',description:'Internship, volunteer, job, donation, sponsorship and partnership enquiries from the website.'},
 {path:'/admin/donations',group:'PAYMENTS',title:'Donations',icon:'research',description:'Review voluntary donation invoices and record reconciled receipts.'},
 {path:'/admin/academy/training-requests',group:'ACADEMY',title:'Training Requests',icon:'mail',description:'Review corporate training proposal requests.'},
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
      "Pending Review",
      "Pending Payment"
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
      "Paid",
      "Void"
    ],
    "search": true,
    "action": "Create invoice"
  },
  {
    "path": "/admin/membership/policy-experts",
    "group": "MEMBERSHIP",
    "title": "Policy Experts Directory",
    "icon": "people",
    "description": "Review eligible member profiles and manage public directory listings.",
    "filters": ["All", "Pending review", "Approved", "Changes requested", "Suspended", "Removed"],
    "search": true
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
      "Paid",
      "Void",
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
    "path": "/admin/password-resets",
    "group": "ADMIN ONLY",
    "title": "Password Resets",
    "icon": "mail",
    "description": "Send members a secure email link to set a new password."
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
    "path": "/admin/innovation/roles",
    "group": "MODULES",
    "title": "Innovation Staff Roles",
    "icon": "people",
    "description": "Assign Innovation Lab administrators and cohort-scoped challenge coordinators.",
    "search": false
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
      "All",
      "Draft"
    ],
    "search": true,
    "action": "Create event"
  },
  {
    "path": "/admin/campaigns",
    "group": "MODULES",
    "title": "Content Management",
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
    "group": "CONFERENCE",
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
  },
  {
    "path": "/admin/conference/rounds",
    "group": "CONFERENCE",
    "title": "Review Rounds",
    "icon": "research",
    "description": "Manage peer-review rounds and deadlines."
  },
  {
    "path": "/admin/conference/reviewers",
    "group": "CONFERENCE",
    "title": "Reviewer Applications",
    "icon": "people",
    "description": "Review reviewer applications and expertise.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/conference/config",
    "group": "CONFERENCE",
    "title": "Configuration",
    "icon": "research",
    "description": "Manage conference settings, images and documents.",
    "action": "Save configuration"
  },
  {
    "path": "/admin/conference/categories",
    "group": "CONFERENCE",
    "title": "Submission Categories",
    "icon": "research",
    "description": "Manage conference submission categories.",
    "action": "Add Category"
  },
  {
    "path": "/admin/conference/invoices",
    "group": "CONFERENCE",
    "title": "Conference Invoices",
    "icon": "research",
    "description": "Manage conference billing.",
    "filters": [
      "All",
      "Issued",
      "Paid",
      "Void"
    ],
    "search": true
  },
  {
    "path": "/admin/innovation/cohorts",
    "group": "INNOVATION LAB",
    "title": "Cohorts",
    "icon": "people",
    "description": "Manage innovation cohorts."
  },
  {
    "path": "/admin/innovation/judges",
    "group": "INNOVATION LAB",
    "title": "Judge Applications",
    "icon": "people",
    "description": "Review judge applications.",
    "filters": [
      "All",
      "Pending"
    ],
    "search": true
  },
  {
    "path": "/admin/innovation/submissions",
    "group": "INNOVATION LAB",
    "title": "Submissions",
    "icon": "research",
    "description": "Manage innovation entries and evaluations.",
    "filters": [
      "All",
      "Draft"
    ],
    "search": true
  },
  {
    "path": "/admin/innovation/invoices",
    "group": "INNOVATION LAB",
    "title": "Innovation Invoices",
    "icon": "research",
    "description": "Manage innovation billing.",
    "filters": [
      "All",
      "Issued",
      "Paid",
      "Void"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/programmes",
    "group": "ACADEMY",
    "title": "Programmes",
    "icon": "education",
    "description": "Manage learning programmes.",
    "search": true,
    "action": "Add programme"
  },
  {
    "path": "/admin/academy/offerings",
    "group": "ACADEMY",
    "title": "Offerings",
    "icon": "education",
    "description": "Manage scheduled programme offerings.",
    "filters": [
      "All",
      "Published",
      "Draft"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/enrollments",
    "group": "ACADEMY",
    "title": "Enrollments",
    "icon": "people",
    "description": "Manage programme enrolments.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/invoices",
    "group": "ACADEMY",
    "title": "Academy Invoices",
    "icon": "research",
    "description": "Manage Academy billing.",
    "filters": [
      "All",
      "Issued",
      "Paid",
      "Void"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/bookings",
    "group": "ACADEMY",
    "title": "Institutional Bookings",
    "icon": "people",
    "description": "Manage institutional training bookings.",
    "search": true
  },
  {
    "path": "/admin/academy/training-resources",
    "group": "ACADEMY",
    "title": "Training Resources",
    "icon": "education",
    "description": "Manage learning resources."
  },
  {
    "path": "/admin/academy/e-learning/programmes",
    "group": "E-LEARNING",
    "title": "E-Learning Programmes",
    "icon": "education",
    "description": "Manage online learning programmes.",
    "search": true
  },
  {
    "path": "/admin/academy/e-learning/enrollments",
    "group": "E-LEARNING",
    "title": "E-Learning Enrollments",
    "icon": "people",
    "description": "Manage online learner enrolments.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/e-learning/quiz-attempts",
    "group": "E-LEARNING",
    "title": "Quiz Attempts",
    "icon": "check",
    "description": "Review learner quiz attempts.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/e-learning/progress",
    "group": "E-LEARNING",
    "title": "Module Progress",
    "icon": "research",
    "description": "Monitor module completion.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/academy/e-learning/credits",
    "group": "E-LEARNING",
    "title": "Learner Credits",
    "icon": "education",
    "description": "Manage programme credits.",
    "filters": [
      "All"
    ],
    "search": true
  },
  {
    "path": "/admin/events/create",
    "group": "EVENTS",
    "title": "Create Event",
    "icon": "people",
    "description": "Configure new events, pricing and registration.",
    "action": "Create Event"
  },
  {
    "path": "/admin/events/registrations",
    "group": "EVENTS",
    "title": "All Registrations",
    "icon": "people",
    "description": "Manage event attendees.",
    "filters": [
      "All",
      "Pending"
    ]
  },
  {
    "path": "/admin/events/institutional-orders",
    "group": "EVENTS",
    "title": "Institutional Orders",
    "icon": "research",
    "description": "Manage institutional event orders.",
    "filters": [
      "All",
      "Paid"
    ]
  },
  {
    "path": "/admin/events/refund-requests",
    "group": "EVENTS",
    "title": "Refund Requests",
    "icon": "arrow",
    "description": "Review event refund requests.",
    "filters": [
      "All"
    ]
  },
  {
    "path": "/admin/events/invoices",
    "group": "EVENTS",
    "title": "Event Invoices",
    "icon": "research",
    "description": "Manage event billing.",
    "filters": [
      "All",
      "Issued",
      "Paid",
      "Void"
    ],
    "search": true
  },
  {
    "path": "/admin/events/marketing",
    "group": "EVENTS",
    "title": "Marketing Attribution",
    "icon": "advocacy",
    "description": "Review event marketing attribution."
  },
  {
    "path": "/admin/events/agencies",
    "group": "EVENTS",
    "title": "Agencies",
    "icon": "people",
    "description": "Manage event agencies.",
    "action": "Add Agency"
  },
  {
    "path": "/admin/events/promo-codes",
    "group": "EVENTS",
    "title": "Promo Codes",
    "icon": "star",
    "description": "Manage event promotional codes.",
    "action": "Add Code"
  },
  {
    "path": "/editorial/news",
    "group": "EDITORIAL",
    "title": "News Articles",
    "icon": "research",
    "description": "Manage news articles.",
    "action": "New Article"
  },
  {
    "path": "/editorial/gallery",
    "group": "EDITORIAL",
    "title": "Gallery",
    "icon": "star",
    "description": "Manage gallery content.",
    "filters": [
      "All"
    ]
  },
  {
    "path": "/editorial/journal",
    "group": "EDITORIAL",
    "title": "Journal Issues",
    "icon": "education",
    "description": "Manage journal issues and articles.",
    "action": "Create First Issue"
  },
  {
    "path": "/editorial/campaigns",
    "group": "EDITORIAL",
    "title": "Campaigns",
    "icon": "advocacy",
    "description": "Manage editorial campaigns.",
    "action": "New Campaign"
  },
  {
    "path": "/editorial/newsletters",
    "group": "EDITORIAL",
    "title": "Newsletters",
    "icon": "mail",
    "description": "Manage newsletters."
  },
  {
    "path": "/editorial/team",
    "group": "EDITORIAL",
    "title": "Team Management",
    "icon": "people",
    "description": "Manage editorial team.",
    "search": true
  }
];
export const adminGroups=["GENERAL","MEMBERSHIP","NOMINATIONS","PAYMENTS","ADMIN ONLY","MODULES","CONFERENCE","INNOVATION LAB","ACADEMY","E-LEARNING","EVENTS","EDITORIAL"];
export const quickLinks=['/admin/members/pending','/admin/members','/admin/members/invoices','/admin/nominations','/admin/refunds','/admin/events','/admin/campaigns','/admin/conference/submissions'];
export const modules=['/admin','/admin/conference','/admin/innovation','/admin/academy','/admin/events','/admin/campaigns','/admin/conference/submissions','/editorial'];
