import type { Route } from '../types';

export const GOVERNANCE_ROUTES: Route = {
  title: 'Governance',
  menu: [
    {
      title: 'SLA & Claims Governance',
      url: '/sla-claims',
      icon: 'Shield',
    },
    {
      title: 'Document Compliance',
      url: '/document-compliance',
      icon: 'FileText',
    },
  ],
};
