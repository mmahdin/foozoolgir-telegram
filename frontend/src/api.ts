import axios from "axios";

const BASE_URL = "http://localhost:8001";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export interface TgLink {
  name: string;
  label: string;
  created_at: string;
  click_count: number;
  visitors: number[];
  deep_link: string;
  blocked?: boolean;
  user_id?: number;
  user?: TgUser | null;
}

export interface TgUser {
  id: number;
  first_name: string;
  last_name: string;
  username: string;
  is_bot: boolean;
  language_code: string;
  first_seen: string;
  last_seen: string;
  profile_photo_path: string;
  source_links: string[];
  message_count: number;
  is_blocked: boolean;
  is_premium: boolean;
}

export interface TgMessage {
  message_id: number;
  text: string;
  date: string;
  type: string;
  media_info?: Record<string, any>;
  user_id?: number;
  user?: TgUser;
}

export interface SentMessage {
  id: string;
  user_id: number;
  message_id: number;
  text: string;
  sent_at: string;
  deleted: boolean;
  source?: "panel" | "bot";
  edited?: boolean;
  edited_at?: string;
}

export interface Stats {
  total_users: number;
  total_links: number;
  total_messages: number;
  total_clicks: number;
  total_sent_messages: number;
  bot_username: string;
  bot_token_set: boolean;
}

export interface BotMessage {
  key: string;
  title: string;
  description: string;
  variables: string[];
  text: string;
}

export interface SpecialMessageEntry {
  user_id: number;
  user: TgUser | null;
  messages: Record<string, string>;
}

// ─────────────────────────────────────────────────────────
// Links API
// ─────────────────────────────────────────────────────────

export const fetchLinks = async (): Promise<TgLink[]> => {
  const res = await api.get("/api/links");
  return res.data.links;
};

export const createLink = async (name: string, label: string): Promise<TgLink> => {
  const res = await api.post("/api/links", { name, label });
  return res.data;
};

export const deleteLink = async (name: string): Promise<void> => {
  await api.delete(`/api/links/${name}`);
};

export const fetchLinkVisitors = async (name: string) => {
  const res = await api.get(`/api/links/${name}/visitors`);
  return res.data;
};

export const blockLink = async (name: string, reason: string = ""): Promise<void> => {
  await api.post("/api/links/block", { name, reason });
};

export const unblockLink = async (name: string): Promise<void> => {
  await api.post("/api/links/unblock", { name });
};

export const fetchBlockedLinks = async () => {
  const res = await api.get("/api/links/blocked");
  return res.data.blocked_links;
};

// ─────────────────────────────────────────────────────────
// Users API
// ─────────────────────────────────────────────────────────

export const fetchUsers = async (): Promise<TgUser[]> => {
  const res = await api.get("/api/users");
  return res.data.users;
};

export const fetchUser = async (userId: number): Promise<TgUser> => {
  const res = await api.get(`/api/users/${userId}`);
  return res.data;
};

export const fetchUserMessages = async (userId: number) => {
  const res = await api.get(`/api/users/${userId}/messages`);
  return res.data;
};

export const fetchUserSentMessages = async (userId: number): Promise<SentMessage[]> => {
  const res = await api.get(`/api/users/${userId}/sent-messages`);
  return res.data.sent_messages;
};

export const sendMessageToUser = async (userId: number, text: string): Promise<SentMessage> => {
  const res = await api.post(`/api/users/${userId}/send-message`, { text });
  return res.data.sent_message;
};

export const deleteSentMessage = async (entryId: string): Promise<void> => {
  await api.delete(`/api/sent-messages/${entryId}`);
};

export const getUserPhotoUrl = (userId: number) =>
  `${BASE_URL}/api/users/${userId}/photo`;

export const getUserMediaUrl = (filename: string) =>
  `${BASE_URL}/api/media/${filename}`;

export const blockUser = async (userId: number): Promise<void> => {
  await api.delete(`/api/users/${userId}/block`);
};

export const unblockUser = async (userId: number): Promise<void> => {
  await api.delete(`/api/users/${userId}/unblock`);
};

export const deleteUser = async (userId: number): Promise<void> => {
  await api.delete(`/api/users/${userId}`);
};

export const getUserLink = async (userId: number): Promise<{ token: string; deep_link: string }> => {
  const res = await api.get(`/api/users/${userId}/link`);
  return res.data;
};

export const revokeUserLink = async (userId: number): Promise<void> => {
  await api.delete(`/api/users/${userId}/link`);
};

export const deleteUserMessage = async (userId: number, messageId: number): Promise<void> => {
  await api.delete(`/api/users/${userId}/messages/${messageId}`);
};

// ─────────────────────────────────────────────────────────
// Stats API
// ─────────────────────────────────────────────────────────

export const fetchStats = async (): Promise<Stats> => {
  const res = await api.get("/api/stats");
  return res.data;
};

export const fetchBotInfo = async () => {
  const res = await api.get("/api/bot/info");
  return res.data;
};

// ─────────────────────────────────────────────────────────
// Bot Messages API
// ─────────────────────────────────────────────────────────

export const fetchBotMessages = async (): Promise<BotMessage[]> => {
  const res = await api.get("/api/bot-messages");
  return res.data.messages;
};

export const updateBotMessage = async (key: string, text: string): Promise<BotMessage> => {
  const res = await api.put(`/api/bot-messages/${key}`, { text });
  return res.data;
};

export const resetBotMessage = async (key: string): Promise<BotMessage> => {
  const res = await api.delete(`/api/bot-messages/${key}`);
  return res.data;
};

export const addBotMessage = async (key: string, title: string, description: string, text: string, variables: string[]): Promise<BotMessage> => {
  const res = await api.post("/api/bot-messages", { key, title, description, text, variables });
  return res.data;
};

// ─────────────────────────────────────────────────────────
// Special Messages API
// ─────────────────────────────────────────────────────────

export const fetchSpecialMessages = async (): Promise<SpecialMessageEntry[]> => {
  const res = await api.get("/api/special-message");
  return res.data.entries;
};

export const setSpecialMessage = async (
  userId: number,
  key: string,
  text: string
): Promise<void> => {
  await api.post("/api/special-messages", { user_id: userId, key, text });
};

export const deleteSpecialMessage = async (userId: number, key: string): Promise<void> => {
  await api.delete(`/api/special-messages/${userId}/${key}`);
};

// ─────────────────────────────────────────────────────────
// Settings API
// ─────────────────────────────────────────────────────────

export const fetchSettings = async () => {
  const res = await api.get("/api/settings");
  return res.data;
};

export const updateSettings = async (data: Record<string, string>): Promise<void> => {
  await api.post("/api/settings", data);
};

export const setWebhook = async (webhookUrl: string): Promise<void> => {
  await api.post("/api/bot/webhook", { webhook_url: webhookUrl });
};

export const deleteWebhook = async (): Promise<void> => {
  await api.post("/api/bot/webhook/delete");
};
