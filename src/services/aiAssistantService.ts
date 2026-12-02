import { AssistantChatMessage, AssistantContextPayload } from '../types/sepehr';
import { API_ENDPOINTS } from './apiIntegrations';

/**
 * [API_INTEGRATION_POINT: OFFICER_AI_ASSISTANT]
 * لایه ارتباط با سرویس دستیار هوشمند مأمور و سامانه سپهر.
 * در حال حاضر درخواست‌ها به مسیر سمت سرور `/api/officer-assistant/chat` (متصل به Gemini)
 * ارسال می‌شوند. برای اتصال مستقیم به سرویس هوش مصنوعی اختصاصی سازمان در آینده،
 * کافی است متغیر محیطی `VITE_OFFICER_AI_API_URL` را تنظیم یا همین تابع را جایگزین کنید.
 */
const ASSISTANT_ENDPOINT =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_OFFICER_AI_API_URL ||
  API_ENDPOINTS.OFFICER_AI_ASSISTANT;

export interface AssistantReplyResponse {
  reply: string;
  provider: string;
  model: string;
}

export async function sendAssistantMessage(
  messages: Pick<AssistantChatMessage, 'role' | 'text'>[],
  context: AssistantContextPayload
): Promise<AssistantReplyResponse> {
  const response = await fetch(ASSISTANT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages,
      context,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AssistantReplyResponse> & {
    error?: string;
  };

  if (!response.ok || !data.reply) {
    throw new Error(
      data.error || `خطا در دریافت پاسخ دستیار هوشمند (کد وضعیت ${response.status}).`
    );
  }

  return {
    reply: data.reply,
    provider: data.provider || 'gemini',
    model: data.model || 'gemini-4-hydrogen',
  };
}

export interface AssistantTtsResponse {
  audioBase64: string;
  mimeType: string;
  spokenText: string;
  model: string;
}

export async function synthesizeAssistantSpeech(
  text: string,
  portalMode: 'citizen' | 'officer'
): Promise<AssistantTtsResponse> {
  const response = await fetch('/api/officer-assistant/tts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text, portalMode }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AssistantTtsResponse> & {
    error?: string;
  };

  if (!response.ok || !data.audioBase64) {
    throw new Error(
      data.error || `خطا در تولید صدای آواتار (کد وضعیت ${response.status}).`
    );
  }

  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType || 'audio/wav',
    spokenText: data.spokenText || text,
    model: data.model || 'gemini-3.8-flash-lite-tts',
  };
}

export function getContextualSuggestions(context: AssistantContextPayload): string[] {
  if (context.portalMode === 'officer') {
    const isReferral = context.officerRole?.includes('افسر ارجاع');
    if (context.selectedCaseTrackingCode) {
      if (isReferral) {
        return [
          'بر اساس خلاصه این پرونده، کدام‌یک از ۶ دایره کلانتری صلاحیت رسیدگی دارد و چرا؟',
          'پیش از ثبت اولیه و ارجاع، آیا اطلاعات خلاصه برای تشخیص دایره مقصد کافی است یا باید به شاکی مرجوع شود؟',
          'در ارجاع این موضوع به رئیس دایره، چه نکته یا دستور کوتاهی بهتر است قید شود؟',
        ];
      }
      return [
        'بر اساس جزئیات پرونده، اولویت اول و اقدام اجرایی رئیس دایره در این مرحله چیست؟',
        'آیا مدارک و اطلاعات ثبت‌شده کامل است یا نیاز به مرجوع کردن به شاکی یا افسر ارجاع دارد؟',
        'چه گواهی یا گزارش نهایی برای این پرونده باید صادر و ثبت شود؟',
      ];
    }

    if (isReferral) {
      return [
        'تفاوت محدوده کاری ۶ دایره کلانتری در توزیع پرونده‌های سپهر چیست؟',
        'چه پرونده‌هایی را مستقیم به خدمات قضایی و چه پرونده‌هایی را به تجسس یا اطلاعات ارجاع دهم؟',
        'چه زمانی پرونده در مرحله اولیه به جای ارجاع به دایره، باید به شاکی مرجوع شود؟',
      ];
    }

    return [
      'روند رسیدگی به پرونده‌های جدید و مشاهده‌شده در کارتابل رئیس دایره چگونه است؟',
      'اگر پرونده‌ای اشتباهاً به این دایره ارجاع شده باشد، چگونه به افسر ارجاع برگردانم؟',
      'نحوه صدور گواهی یا ثبت اختتام نهایی پرونده در دایره چگونه انجام می‌شود؟',
    ];
  }

  if (context.screen === 'wizard' && context.activeCaseTitle) {
    return [
      `برای ثبت «${context.activeCaseTitle}» در گام ${context.wizardStep || 1} چه اطلاعاتی مهم‌تر است؟`,
      'چه مدارکی باید آماده شود و کلانتری چه استعلامی را خودکار می‌گیرد؟',
      'این پرونده در کلانتری رسیدگی می‌شود یا به مرجع دیگری برون‌سپاری می‌شود؟',
    ];
  }

  if (context.section === 'cases') {
    return [
      'اگر پرونده برای سوال تکمیلی برگشت خورد، چه نکاتی را بنویسم؟',
      'معرفی‌نامه یا گواهی صادرشده زیر پرونده چطور قابل ارائه به مراجع است؟',
      'تفاوت وضعیت در انتظار تایید کلانتری و ارجاع به یگان تخصصی چیست؟',
    ];
  }

  return [
    'افسر کلانتری هنگام بررسی پرونده آنلاین به چه اطلاعاتی اولویت می‌دهد؟',
    'کدام خدمات در خود کلانتری انجام می‌شود و کدام‌ها برون‌سپاری دارند؟',
    'چطور بین ثبت شکایت و خدمات غیرجرمی کلانتری انتخاب کنم؟',
  ];
}
