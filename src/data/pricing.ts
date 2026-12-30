export type PlanId = 'landing' | 'custom' | 'software';
export type Tier = 'basic' | 'premium' | 'enterprise' | 'none';

export interface ComparisonRow {
  feature: string;
  description: string;
  landing: { text: string; status: Tier };
  custom: { text: string; status: Tier };
  software: { text: string; status: Tier };
}

export const comparisonData: ComparisonRow[] = [
  { feature: "Design", description: "How far the look is tailored to your brand.",
    landing: { text: "Clean grid layout", status: 'basic' }, custom: { text: "Fully custom layouts", status: 'premium' }, software: { text: "Custom interface for your workflow", status: 'enterprise' } },
  { feature: "Pages", description: "How many we design and build.",
    landing: { text: "1 page", status: 'basic' }, custom: { text: "Up to 12 pages", status: 'premium' }, software: { text: "Unlimited", status: 'enterprise' } },
  { feature: "Load time target", description: "What we tune the finished build towards.",
    landing: { text: "1.2 seconds", status: 'basic' }, custom: { text: "0.4 seconds", status: 'premium' }, software: { text: "0.1 seconds", status: 'enterprise' } },
  { feature: "Database and backend", description: "Storage, accounts and content editing.",
    landing: { text: "", status: 'none' }, custom: { text: "Headless CMS", status: 'premium' }, software: { text: "Custom portal and database", status: 'enterprise' } },
  { feature: "AI and automation", description: "Repetitive work handled for you.",
    landing: { text: "", status: 'none' }, custom: { text: "Zapier and webhook automations", status: 'basic' }, software: { text: "Custom AI agents", status: 'enterprise' } },
  { feature: "Search", description: "Setup that helps people find you on Google.",
    landing: { text: "Basic metadata", status: 'basic' }, custom: { text: "Advanced SEO plan", status: 'premium' }, software: { text: "Advanced SEO plan", status: 'enterprise' } },
  { feature: "Support", description: "Updates, monitoring and fixes.",
    landing: { text: "3 years, standard", status: 'basic' }, custom: { text: "3 years, priority", status: 'premium' }, software: { text: "24/7, dedicated", status: 'enterprise' } },
  { feature: "Staff tools", description: "Panels to manage people, pipelines and documents.",
    landing: { text: "", status: 'none' }, custom: { text: "", status: 'none' }, software: { text: "Full HRM or CRM portal", status: 'enterprise' } },
  { feature: "Delivery", description: "From agreed scope to launch.",
    landing: { text: "5 to 7 days", status: 'basic' }, custom: { text: "14 to 21 days", status: 'premium' }, software: { text: "Released in stages", status: 'enterprise' } },
];

export const faqData = [
  { q: "What does the 3 years free maintenance include?", a: "It covers regular dependency upgrades, security updates, minor bug fixes, hosting adjustments, and performance checkups. We make sure your site stays fast and secure without any monthly fees." },
  { q: "Can we upgrade our plan later?", a: "Yes. You can start with a custom website and add a dashboard, CRM database, or AI automation layer later without rewriting anything." },
  { q: "What tech stack do you use?", a: "React, Next.js and TypeScript on the frontend. Node.js, Python and PostgreSQL on the backend. We deploy on AWS, Vercel and Docker." },
  { q: "Are there any recurring hosting costs?", a: "We help you deploy directly to platforms like Vercel, Netlify, or AWS under your own account. Many basic plans are free or low-cost ($10-20/month), meaning you only pay the direct hosting charges. We charge no markup." },
  { q: "How do your AI integrations save business time?", a: "They take over repetitive jobs such as reading documents, checking invoices, processing customer intake and syncing databases, so your team doesn't have to." },
];
