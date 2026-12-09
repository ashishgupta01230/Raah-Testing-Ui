export interface TrustCue {
  icon: string;
  label: string;
}

export interface ComparisonRow {
  topic: string;
  taxi: string;
  raah: string;
}

export interface HowItWorksStep {
  number: string;
  icon: string;
  title: string;
  copy: string;
}

export interface RoleCard {
  role: 'Saathi' | 'Raahi';
  icon: string;
  tagline: string;
  copy: string;
  cta: string;
  query: 'saathi' | 'raahi';
  accent: 'emerald' | 'amber';
}

export interface CorridorExample {
  from: string;
  to: string;
  context: string;
}

export interface SafetyPillar {
  icon: string;
  title: string;
  copy: string;
}

export const TRUST_CUES: TrustCue[] = [
  { icon: 'fa fa-envelope-o', label: 'Email-verified members' },
  { icon: 'fa fa-ban', label: 'No booking commission' },
  { icon: 'fa fa-user', label: 'You decide contact' },
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    topic: 'Booking model',
    taxi: 'Pay per trip, surge pricing',
    raah: 'No booking commission',
  },
  {
    topic: 'People',
    taxi: 'A stranger assigned each time',
    raah: 'Members you meet first in the app',
  },
  {
    topic: 'Stops',
    taxi: 'Fixed pickup points',
    raah: 'Up to 5 ordered points per leg',
  },
  {
    topic: 'Coordination',
    taxi: 'App-assigned',
    raah: 'You agree the time and meeting point in chat',
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    number: '01',
    icon: 'fa fa-map-o',
    title: 'Create your route',
    copy: 'Enter your start and end cities, up to five ordered points per leg, travel days and departure time. Save a draft and come back.',
  },
  {
    number: '02',
    icon: 'fa fa-random',
    title: 'See explained matches',
    copy: 'Every lead says what matched: Full Route or Useful Segment, shared points, common days, both times and the gap.',
  },
  {
    number: '03',
    icon: 'fa fa-handshake-o',
    title: 'Connect with consent',
    copy: 'Send a fixed request message. The other member decides. Chat opens only when both sides agree.',
  },
  {
    number: '04',
    icon: 'fa fa-users',
    title: 'Travel together',
    copy: 'Decide the meeting point and shared portion in chat. Rate the connection afterwards.',
  },
];

export const ROLE_CARDS: RoleCard[] = [
  {
    role: 'Saathi',
    icon: 'fa fa-car',
    tagline: 'Travel this route often and can share it',
    copy: 'Set your route, see who travels your way, and decide who to connect with. A vehicle appears only for a Raahi at registration.',
    cta: 'Join as Saathi',
    query: 'saathi',
    accent: 'emerald',
  },
  {
    role: 'Raahi',
    icon: 'fa fa-user',
    tagline: 'Looking for someone to travel with',
    copy: 'You are looking for someone to travel with. Enter your route and see members who cover it.',
    cta: 'Join as Raahi',
    query: 'raahi',
    accent: 'amber',
  },
];

export const CORRIDOR_EXAMPLES: CorridorExample[] = [
  { from: 'Vinay Nagar', to: 'Badarpur', context: 'South Delhi · weekday mornings' },
  { from: 'Rohini', to: 'Connaught Place', context: 'North Delhi · weekday mornings' },
  { from: 'Dwarka', to: 'Cyber City', context: 'West Delhi · weekday mornings' },
  { from: 'Noida', to: 'Okhla', context: 'NCR cross-city · weekday mornings' },
];

export const SAFETY_PILLARS: SafetyPillar[] = [
  {
    icon: 'fa fa-check-circle',
    title: 'Verified members',
    copy: 'Members verify their email before they can use routes and leads. Profiles show only the public view: name, photo, gender, vehicle, verified badge, rating and current route.',
  },
  {
    icon: 'fa fa-comments-o',
    title: 'Consent before contact',
    copy: 'A request is sent with a fixed message. Chat opens only after the other member accepts. Contact details are never shown on the platform.',
  },
  {
    icon: 'fa fa-flag-o',
    title: 'Safety tools any time',
    copy: 'Block and report are always available in a lead, connection or chat. Reports go to a human review queue.',
  },
];

export const PRODUCT_FACTS: string[] = [
  'Up to 5 points per leg',
  'Full Route and Useful Segment matching',
  'Every match explains itself',
  'In-app chat after mutual consent',
  'Block and report any time',
];
