export interface UserProfile {
  id: string;
  username: string;
  titles: string[];
  wallet_balance: number;
  streak_count: number;
  is_member: boolean;
  last_streak_update?: string;
  is_bot?: boolean;
}

export interface Book {
  id: string;
  owner_id: string;
  title: string;
  author?: string;
  cover_url?: string;
  description?: string;
  genre: string;
  buy_now_price: number;
  current_bid?: number;
  bid_count?: number;
  ends_at?: string;
  status: 'available' | 'sold' | 'vaulted';
  condition_video_url?: string;
  created_at: string;
}

export interface Auction {
  id: string;
  book_id: string;
  room_id: string;
  current_highest_bid: number;
  highest_bidder_id?: string;
  end_time: string;
  seller_id: string;
  status: 'active' | 'completed' | 'expired';
  is_resolved?: boolean;
  created_at?: string;
  bid_count?: number;
}

export interface Trade {
  id: string;
  initiator_id: string;
  receiver_id: string;
  book_ids: string[];
  status: 'pending' | 'accepted' | 'declined' | 'completed';
}

export interface SystemCycle {
  id: string;
  start_date: string;
  cycle_number: number;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  book_id: string;
  added_at: string;
}
