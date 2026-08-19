export type Profile = {
  id: string;
  handle: string;
  created_at: string;
};

export type Venue = {
  id: string;
  name: string;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  hours: string | null;
  cover: string | null;
  tags: string[];
  phone: string | null;
  website: string | null;
  instagram: string | null;
  approved: boolean;
  submitted_by: string | null;
  created_at: string;
};

export type VenueWithDistance = Venue & {
  distance_km: number;
};

export type EventRow = {
  id: string;
  venue_id: string;
  event_date: string;
  title: string;
  description: string | null;
  start_time: string | null;
  cover: string | null;
  source: string;
  submitted_by: string | null;
  created_at: string;
};

export type CommentRow = {
  id: string;
  venue_id: string;
  user_id: string;
  body: string;
  comment_date: string;
  flag_count: number;
  hidden: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'handle'> | null;
};

export type VoteRow = {
  id: string;
  venue_id: string;
  user_id: string;
  vote_type: 'up' | 'down';
  created_at: string;
};

export type VenueDailyStats = {
  id: string;
  venue_id: string;
  stat_date: string;
  upvotes: number;
  downvotes: number;
  comment_count: number;
};

export const NEIGHBORHOODS = [
  'Highland Park',
  'Glassell Park',
  'Cypress Park',
  'Eagle Rock',
  'Silver Lake',
  'Echo Park',
  'DTLA',
  'Arts District',
] as const;

export type Neighborhood = (typeof NEIGHBORHOODS)[number];
