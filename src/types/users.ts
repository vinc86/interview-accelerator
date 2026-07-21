export interface UserProfile {
  id: string;
  email: string;
  hasAccelerator: boolean;
  tier: 'founding' | 'early' | null;
  isAdmin: boolean;
  createdAt: string;
}