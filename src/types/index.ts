export interface User {
  id: number;
  telegram_id: number;
  username: string | null;
  first_name: string;
  last_name: string | null;
  is_blocked: boolean;
  created_at: string;
  last_active: string | null;
  total_links: number;
  total_detections: number;
  profile_photo?: string | null;
}

export interface TrackingLink {
  id: number;
  owner_id: number;
  owner_telegram_id: number;
  owner_name: string;
  code: string;
  full_link: string;
  is_active: boolean;
  is_blocked: boolean;
  created_at: string;
  click_count: number;
  last_clicked: string | null;
  label: string | null;
}

export interface Detection {
  id: number;
  link_id: number;
  link_code: string;
  owner_id: number;
  owner_telegram_id: number;
  owner_name: string;
  visitor_id: number;
  visitor_telegram_id: number;
  visitor_name: string;
  detected_at: string;
  notified_owner: boolean;
  notified_visitor: boolean;
}

export interface Message {
  id: number;
  telegram_message_id: number;
  user_id: number;
  user_telegram_id: number;
  user_name: string;
  direction: 'in' | 'out';
  message_type: 'text' | 'photo' | 'video' | 'audio' | 'document' | 'sticker' | 'voice' | 'animation';
  text: string | null;
  file_id: string | null;
  file_url: string | null;
  caption: string | null;
  sent_at: string;
  is_deleted: boolean;
}

export interface BotMessage {
  id: number;
  key: string;
  label: string;
  text: string;
  description: string;
  variables: string[];
  updated_at: string;
}

export interface BotConfig {
  bot_token: string;
  bot_username: string;
  admin_id: number;
  is_running: boolean;
  webhook_url: string | null;
  welcome_enabled: boolean;
  notifications_enabled: boolean;
  auto_block_suspicious: boolean;
}

export interface Stats {
  total_users: number;
  active_users: number;
  blocked_users: number;
  total_links: number;
  active_links: number;
  blocked_links: number;
  total_detections: number;
  detections_today: number;
  messages_today: number;
  bot_status: 'running' | 'stopped' | 'error';
}

export interface ChatMessage {
  id: number;
  direction: 'in' | 'out';
  message_type: string;
  text: string | null;
  file_url: string | null;
  caption: string | null;
  sent_at: string;
  is_deleted: boolean;
  telegram_message_id: number;
}
