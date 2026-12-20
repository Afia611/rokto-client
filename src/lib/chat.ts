import { publicApiFetch } from "./api";

/**
 * Client-side chat constants and static fallback content for Rokto Guide.
 * Keep the limits in sync with blood-donation-server (`src/lib/chat.ts`).
 */

export const CHAT_MAX_MESSAGE_LENGTH = 1000;
export const CHAT_MAX_HISTORY_MESSAGES = 10;
export const CHAT_MAX_TOTAL_CHARACTERS = 4000;
export const CHAT_REQUEST_TIMEOUT_MS = 25_000;

export const WHO_ELIGIBILITY_URL =
  "https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood";
export const WHO_DONATION_FAQ_URL =
  "https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood";

export type ChatLocale = "en" | "bn";
export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatSuggestedQuestions {
  en: string[];
  bn: string[];
}

export interface ChatSource {
  title: string;
  url: string;
}

export interface ChatSuccessResponse {
  mode: "ai";
  reply: string;
  suggestedQuestions: ChatSuggestedQuestions;
  sources: ChatSource[];
}

export const DEFAULT_SUGGESTED_QUESTIONS: ChatSuggestedQuestions = {
  en: [
    "Who can donate blood?",
    "How should I prepare before donating?",
    "What happens during a blood donation?",
    "What should I do after donating?",
    "How often can I donate blood?",
  ],
  bn: [
    "কে রক্ত দিতে পারবেন?",
    "রক্ত দেওয়ার আগে কী প্রস্তুতি নেব?",
    "রক্ত দেওয়ার সময় কী হয়?",
    "রক্ত দেওয়ার পরে কী করব?",
    "কত দিন পরপর রক্ত দেওয়া যায়?",
  ],
};

export const CHAT_SOURCES: ChatSource[] = [
  { title: "WHO — Who can give blood?", url: WHO_ELIGIBILITY_URL },
  { title: "WHO — Blood products: Blood donation (Q&A)", url: WHO_DONATION_FAQ_URL },
];

/**
 * Curated static FAQ shown when the AI route is unavailable (missing API key,
 * quota, timeout, provider failure, offline, etc.). Content is based on the
 * same WHO sources as the server's curated knowledge.
 */
export interface StaticFaqItem {
  id: string;
  question: Record<ChatLocale, string>;
  answer: Record<ChatLocale, string>;
  sourceUrl: string;
  sourceLabel: Record<ChatLocale, string>;
}

export const STATIC_FAQ: StaticFaqItem[] = [
  {
    id: "who-can-donate",
    question: {
      en: "Who can donate blood?",
      bn: "কে রক্ত দিতে পারবেন?",
    },
    answer: {
      en: "Most people can give blood if they are in good health. WHO lists an age range of 18 to 65 (some countries allow 16–17 year-olds with consent, or accept regular donors over 65 at a physician's discretion) and a weight of at least 50 kg (some countries accept 45 kg for a 350 ml donation). You should not donate while unwell or when you have an infection. Local eligibility criteria vary, and final screening must be performed by qualified medical personnel at the donation centre.",
      bn: "সুস্থ থাকলে বেশিরভাগ মানুষই রক্ত দিতে পারেন। WHO অনুযায়ী বয়স সাধারণত ১৮ থেকে ৬৫ বছর (কিছু দেশে অভিভাবকের সম্মতিতে ১৬–১৭ বছর বা চিকিৎসকের বিবেচনায় ৬৫ বছরের বেশি নিয়মিত donors) এবং ওজন কমপক্ষে ৫০ কেজি (কিছু দেশে ৩৫০ মিলি দেওয়ার জন্য ৪৫ কেজি)। অসুস্থ থাকলে বা সংক্রমণ থাকলে রক্ত দেওয়া উচিত নয়। স্থানীয় যোগ্যতার নিয়ম ভিন্ন হতে পারে; চূড়ান্ত স্ক্রিনিং অবশ্যই ডোনেশন সেন্টারের যোগ্য চিকিৎসা কর্মী করবেন।",
    },
    sourceUrl: WHO_ELIGIBILITY_URL,
    sourceLabel: {
      en: "WHO — Who can give blood?",
      bn: "WHO — কারা রক্ত দিতে পারেন?",
    },
  },
  {
    id: "before-donating",
    question: {
      en: "How should I prepare before donating?",
      bn: "রক্ত দেওয়ার আগে কী প্রস্তুতি নেব?",
    },
    answer: {
      en: "The blood service will ask about your medical history, medicines, current health, lifestyle and recent travel, and may check your pulse, blood pressure, weight and haemoglobin with a finger-prick test. Answer honestly and ask staff any questions. Blood services commonly advise eating a meal beforehand and drinking water; follow the instructions from your local donation centre.",
      bn: "রক্তসেবা কেন্দ্র আপনার চিকিৎসা ইতিহাস, ওষুধ, বর্তমান স্বাস্থ্য, জীবনযাত্রা ও সাম্প্রতিক ভ্রমণ সম্পর্কে জানতে চাইবে এবং পালস, রক্তচাপ, ওজন ও আঙুলের রক্ত পরীক্ষায় হিমোগ্লোবিন যাচাই করতে পারে। সৎভাবে উত্তর দিন ও কর্মীদের কাছে প্রশ্ন করুন। সাধারণত রক্ত দেওয়ার আগে খাবার খেয়ে পানি পান করার পরামর্শ দেওয়া হয়; স্থানীয় কেন্দ্রের নির্দেশনা অনুসরণ করুন।",
    },
    sourceUrl: WHO_DONATION_FAQ_URL,
    sourceLabel: {
      en: "WHO — Blood donation Q&A",
      bn: "WHO — রক্তদান বিষয়ক প্রশ্নোত্তর",
    },
  },
  {
    id: "during-donation",
    question: {
      en: "What happens during a blood donation?",
      bn: "রক্ত দেওয়ার সময় কী হয়?",
    },
    answer: {
      en: "The skin inside your elbow is cleaned, then a trained health worker inserts a sterile, single-use needle connected to a blood bag. It usually takes about 10 minutes to donate. In most countries about 450 ml is taken; in some countries a smaller volume is collected.",
      bn: "কনুইয়ের ভেতরের ত্বক পরিষ্কার করে প্রশিক্ষিত স্বাস্থ্যকর্মী একটি জীবাণুমুক্ত, একবার-ব্যবহারযোগ্য সুচ দিয়ে রক্তের ব্যাগের সঙ্গে সংযোগ করেন। রক্ত দিতে সাধারণত প্রায় ১০ মিনিট লাগে। বেশিরভাগ দেশে প্রায় ৪৫০ মিলি রক্ত নেওয়া হয়; কিছু দেশে এর চেয়ে কম পরিমাণ নেওয়া হয়।",
    },
    sourceUrl: WHO_DONATION_FAQ_URL,
    sourceLabel: {
      en: "WHO — Blood donation Q&A",
      bn: "WHO — রক্তদান বিষয়ক প্রশ্নোত্তর",
    },
  },
  {
    id: "after-donating",
    question: {
      en: "What should I do after donating?",
      bn: "রক্ত দেওয়ার পরে কী করব?",
    },
    answer: {
      en: "Rest for 10–15 minutes and have some refreshments, avoid strenuous activity for the rest of the day, and drink plenty of fluids over the next 24 hours. If you feel dizzy, unwell, continue to bleed or have severe pain afterwards, contact a healthcare professional or seek urgent medical care.",
      bn: "১০–১৫ মিনিট বিশ্রাম নিন ও কিছু খাবার-পানীয় নিন, দিনের বাকি সময় কঠোর পরিশ্রম এড়িয়ে চলুন এবং পরের ২৪ ঘণ্টা প্রচুর তরল পান করুন। পরে মাথা ঘোরা, অসুস্থতা, রক্তপাত চলতে থাকা বা তীব্র ব্যথা হলে চিকিৎসা পেশাজীবীর সঙ্গে যোগাযোগ করুন বা জরুরি চিকিৎসা নিন।",
    },
    sourceUrl: WHO_DONATION_FAQ_URL,
    sourceLabel: {
      en: "WHO — Blood donation Q&A",
      bn: "WHO — রক্তদান বিষয়ক প্রশ্নোত্তর",
    },
  },
  {
    id: "how-often",
    question: {
      en: "How often can I donate blood?",
      bn: "কত দিন পরপর রক্ত দেওয়া যায়?",
    },
    answer: {
      en: "Healthy adults can give blood regularly — at least twice a year according to WHO. The exact interval and eligibility rules are set by your local blood service, so ask your donation centre how soon you can donate again.",
      bn: "WHO অনুযায়ী সুস্থ প্রাপ্তবয়স্করা নিয়মিত — বছরে অন্তত দুইবার রক্ত দিতে পারেন। প্রকৃত বিরতি ও যোগ্যতার নিয়ম স্থানীয় রক্তসেবা কেন্দ্র নির্ধারণ করে, তাই আবার কখন রক্ত দিতে পারবেন তা আপনার ডোনেশন সেন্টার থেকে জেনে নিন।",
    },
    sourceUrl: WHO_DONATION_FAQ_URL,
    sourceLabel: {
      en: "WHO — Blood donation Q&A",
      bn: "WHO — রক্তদান বিষয়ক প্রশ্নোত্তর",
    },
  },
];

/**
 * Builds a provider payload that respects the server's message-count and
 * total-character limits, keeping the newest messages. The newest message is
 * always the user's current question.
 */
export function buildChatPayload(messages: ChatMessage[]): ChatMessage[] {
  const selected: ChatMessage[] = [];
  let totalCharacters = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message) continue;
    if (selected.length >= CHAT_MAX_HISTORY_MESSAGES) break;
    if (totalCharacters + message.content.length > CHAT_MAX_TOTAL_CHARACTERS) {
      break;
    }
    selected.unshift(message);
    totalCharacters += message.content.length;
  }
  return selected;
}

export function sendChatMessage(
  messages: ChatMessage[],
  options: { signal?: AbortSignal } = {},
): Promise<ChatSuccessResponse> {
  return publicApiFetch<ChatSuccessResponse>("/api/chat", {
    method: "POST",
    body: { messages: buildChatPayload(messages) },
    timeoutMs: CHAT_REQUEST_TIMEOUT_MS,
    signal: options.signal,
  });
}
