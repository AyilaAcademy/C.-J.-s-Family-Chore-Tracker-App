export type Role = 'child' | 'parent';

export type ChoreCategory =
  | 'morning_routine'
  | 'after_school'
  | 'weekend_chores'
  | 'evening_routine'
  | 'kitchen_help'
  | 'other';

export type ChoreFrequency = 'daily' | 'school_days' | 'weekend' | 'as_needed';

export type ChoreStatus = 'todo' | 'pending_approval' | 'completed' | 'needs_redo';

export interface Profile {
  id: string;
  name: string;
  role: Role;
  avatar: string;
  color: string;
  points: number;       // Accumulated points for rewards
  balance: number;      // Dollar allowance if applicable
  streakDays: number;
  age?: number;         // Child age (e.g. C. J. 14, K. K. 8, Eva 2)
  targetCarId?: string; // Target classic car being built
  weeklyAllowance?: number; // Weekly cash allowance ($20 for C. J., $10 for K. K.)
  allowanceEnabled?: boolean; // Option for Mom to enable/disable cash allowance
  lastCashOutDate?: string; // Last payout date
  pin?: string;
  notificationEmail?: string;
  notificationPhone?: string;
  notifyOnSubmission?: boolean;
  isGuest?: boolean;
  waterGlassesDate?: string;  // YYYY-MM-DD local date for daily 8-glass tracker
  waterGlassesSlots?: string; // Comma-separated completed slot IDs (max 8 per day)
}

export interface ChoreProofSubmission {
  photoUrl: string;
  submittedAt: string;
  submittedByProfileId: string;
  notes?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  status: 'pending' | 'approved' | 'rejected';
  pointsAwarded?: number;
}

export interface CompletionRewardCard {
  id: string;
  choreId: string;
  choreTitle: string;
  profileId: string;
  profileName: string;
  date: string; // YYYY-MM-DD
  timeCompleted: string; // e.g. "08:00 AM"
  pointsEarned: number;
  rewardAmount: number;
  status: 'pristine_verified' | 'clock_pass_completed';
  category: ChoreCategory;
  photoUrl?: string;
  goldSealTier: 'Classic Gold' | 'Concours Pristine' | 'Grand Tourer';
  notes?: string;
}

export interface Chore {
  id: string;
  title: string;
  description: string;
  category: ChoreCategory;
  assignedToProfileId: string; // profileId or 'all'
  points: number;              // Point value assigned to chore
  rewardAmount: number;        // Dollar allowance value (e.g. 2.00)
  frequency: ChoreFrequency;
  requiresPhoto: boolean;      // True: requires photo verification
  status: ChoreStatus;
  currentSubmission?: ChoreProofSubmission;
  dueTimeText?: string;
  scheduledClockTime?: string; // 24hr format "08:00", "15:30", "19:00"
  scheduledDays?: number[];    // 0=Sun, 1=Mon, ..., 6=Sat
  history: ChorePhotoRecord[];
  ageGroup?: 'all' | 'toddler' | 'junior' | 'teen';
  minAge?: number;
  completedTimes?: number;
  completedWithoutPhoto?: boolean;
}

export interface ChorePhotoRecord {
  id: string;
  choreId: string;
  choreTitle: string;
  category: ChoreCategory;
  profileId: string;
  profileName: string;
  photoUrl: string;
  notes?: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedAt?: string;
  reviewFeedback?: string;
  pointsEarned: number;
}

export interface AppNotification {
  id: string;
  recipientProfileId: string;
  senderProfileName: string;
  choreTitle: string;
  choreId: string;
  message: string;
  photoUrl?: string;
  timestamp: string;
  read: boolean;
  type: 'chore_submitted' | 'chore_approved' | 'chore_rejected' | 'reward_redeemed' | 'points_awarded';
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  pointCost: number;       // Points needed to redeem
  assignedToProfileId: string; // 'all' or specific child profile
  icon: string;
  claimedCount: number;
  lastClaimedAt?: string;
  category?: string;
}

export interface PointTransaction {
  id: string;
  profileId: string;
  profileName: string;
  amount: number; // positive for earned, negative for redeemed
  description: string;
  timestamp: string;
  type: 'chore_earned' | 'reward_redeemed' | 'bonus_awarded';
}
