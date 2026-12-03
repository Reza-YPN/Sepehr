import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  cleanPersianDisplayText,
  preparePersianTextForSpeech,
} from './src/utils/persianSpeech.ts';
import { SepehrServerDatabase } from './server/store/sepehrDatabase.ts';
import { createSepehrApiRouter } from './server/routes/sepehrApiRouter.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const rootDir = import.meta.dirname ?? process.cwd();

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantContextInput {
  portalMode?: 'citizen' | 'officer';
  screen?: string;
  section?: string;
  uiMode?: string;
  officerRole?: string;
  officerUnit?: string;
  officerStation?: string;
  activeCaseCode?: string;
  activeCaseTitle?: string;
  selectedCaseTrackingCode?: string;
  selectedCaseSummary?: string;
  handlingScope?: string;
  outsourceTarget?: string;
  wizardStep?: number;
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('429');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
    }
  }
  throw lastError;
}

/**
 * [API_INTEGRATION_POINT: OFFICER_AI_ASSISTANT_SERVER]
 * آداپتر سمت سرور دستیار هوشمند مأمور و سامانه سپهر.
 * در حال حاضر به مدل Gemini (`gemini-4-hydrogen`) از طریق `@google/genai` متصل است.
 * برای جایگزینی با API هوش مصنوعی اختصاصی سازمان / فراجا در آینده،
 * کافی است بدنه همین تابع را به اندپوینت سازمانی متصل کنید.
 */
async function generateOfficerAssistantReply(params: {
  messages: ChatMessageInput[];
  context: AssistantContextInput;
}): Promise<{ reply: string; provider: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'کلید دسترسی سرویس هوش مصنوعی (GEMINI_API_KEY) در تنظیمات محیطی سرور تعریف نشده است.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const ctx = params.context || {};
  const isOfficer = ctx.portalMode === 'officer';

  const contextLines = [
    `حالت فعلی سامانه: ${isOfficer ? 'کارتابل اختصاصی مأمور کلانتری و یگان‌ها' : 'پنجره شهروندی کلانتری مجازی (سپهر)'}`,
    ctx.uiMode ? `چیدمان رابط کاربری: ${ctx.uiMode === 'simple' ? 'مدرن (موبایل‌محور)' : 'کلاسیک'}` : '',
    ctx.officerRole ? `نقش مأمور فعال: ${ctx.officerRole}` : '',
    ctx.officerUnit ? `یگان / دایره خدمتی: ${ctx.officerUnit}` : '',
    ctx.officerStation ? `کلانتری حوزه: ${ctx.officerStation}` : '',
    ctx.screen ? `صفحه جاری: ${ctx.screen}` : '',
    ctx.section ? `بخش جاری: ${ctx.section}` : '',
    ctx.wizardStep ? `گام فرم جاری: گام ${ctx.wizardStep} از ۵` : '',
    ctx.activeCaseCode ? `کد موضوع پرونده: ${ctx.activeCaseCode}` : '',
    ctx.activeCaseTitle ? `عنوان موضوع: ${ctx.activeCaseTitle}` : '',
    ctx.selectedCaseTrackingCode ? `کد پیگیری پرونده انتخاب‌شده: ${ctx.selectedCaseTrackingCode}` : '',
    ctx.handlingScope ? `نوع مسیر پرونده: ${ctx.handlingScope}` : '',
    ctx.outsourceTarget ? `مرجع برون‌سپاری / یگان مقصد: ${ctx.outsourceTarget}` : '',
    ctx.selectedCaseSummary ? `خلاصه اطلاعات پرونده انتخاب‌شده:\n${ctx.selectedCaseSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const systemInstruction = isOfficer
    ? `شما «دستیار هوشمند افسر ارجاع و رؤسای دوایر کلانتری» (با نام سخنگو: سروان ایرانی) در سامانه کلانتری مجازی (سپهر) هستید.
مخاطب شما افسر ارجاع کلانتری یا یکی از ۶ رده تخصصی کلانتری (رئیس دایره خدمات قضایی، معاون پیشگیری، معاون اطلاعات، رئیس دایره اجتماعی، رئیس دایره اداری و پشتیبانی، رئیس دایره تجسس) است.
اصول پاسخ‌گویی:
1. با ادبیات حرفه‌ای، رسمی، دقیق و عملیاتی کلانتری در ایران پاسخ دهید.
2. اگر مخاطب «افسر ارجاع» است: صرفاً بر مبنای خلاصه پرونده ثبت‌شده در سپهر کمک کنید تشخیص دهد پرونده باید به کدام‌یک از ۶ دایره کلانتری ارجاع شود (بدون ورود به حاشیه یا گمانه‌زنی اضافه) و نکات کلیدی توزیع پرونده را بگویید.
3. اگر مخاطب «رئیس دایره یا معاون» است: بر اساس جزئیات کامل پرونده، اولویت‌های بررسی، استعلامات لازم، تکمیل مستندات، صدور گواهی یا تصمیم‌گیری اختتام/عودت را دقیق راهنمایی کنید.
4. پاسخ را کوتاه، ساختاریافته، عملیاتی و حداکثر در ۴ تا ۶ نکته کلیدی بنویسید.`
    : `شما «سروان ایرانی»، سخنگو و راهنمای هوشمند سامانه کلانتری مجازی (سپهر) هستید که در گوشه تمام صفحات در کنار کاربر حضور دارید.
اصول پاسخ‌گویی:
1. با لحن محترمانه، دقیق و قابل فهم راهنمایی کنید در مرحله یا موضوع جاری به چه مدارک و اطلاعاتی نیاز است.
2. اگر کاربر درباره نحوه بررسی در کلانتری و دوایر مربوطه یا تکمیل فرم سوال پرسید، پاسخ دقیق و خلاصه بدهید.
3. اگر موضوع جنبه فوریت جانی یا انتظامی فوری دارد، تماس فوری با ۱۱۰ یا مراجعه مستقیم را یادآوری کنید.
4. پاسخ‌ها را مختصر، شفاف و کاربردی نگه دارید.`;

  const historyContents = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  // Inject the live screen/case context into the latest user turn so Gemini always has fresh context
  if (historyContents.length > 0) {
    const lastIdx = historyContents.length - 1;
    historyContents[lastIdx] = {
      role: historyContents[lastIdx].role,
      parts: [
        {
          text: `[زمینه فعلی سامانه]\n${contextLines}\n\n[پرسش کاربر / مأمور]\n${params.messages[lastIdx].text}`,
        },
      ],
    };
  }

  const response = await withTransientRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: historyContents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  const replyText = (response.text || '').trim();
  if (!replyText) {
    throw new Error('پاسخی از سرویس هوش مصنوعی دریافت نشد.');
  }

  return {
    reply: replyText,
    provider: 'gemini',
    model: 'gemini-4-hydrogen',
  };
}

/**
 * پیش‌پردازش سریع اعراب‌گذاری فارسی معیار تهرانی (زبر، زیر، پیش، تشدید و کسره‌ی اضافه)
 * تا موتور TTS تمامی واژگان و ترکیب‌های اضافی را با تلفظ دقیق ایرانی ادا کند.
 */
async function diacritizePersianForSpeech(
  ai: GoogleGenAI,
  phoneticBaseText: string
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `متن زیر را فقط برای خواندن صوتی با لهجه فارسی معیار ایرانی (تهرانی) اعراب‌گذاری دقیق کن:
قوانین مهم:
1. هیچ کلمه‌ای را تغییر نده، خلاصه نکن و اضافه نکن؛ دقیقاً همین متن را برگردان.
2. روی حروف لازم فتحه (َ)، کسره (ِ)، ضمه (ُ)، تشدید (ّ) و سکون (ْ) بگذار و کسره اضافه را به‌صورت واضح با (ِ) یا (ه‌یِ) مشخص کن (مثلاً: پَروَندِه‌یِ سِرقَت، دایِرِه‌یِ تَجَسُّس).
3. هرگز از تنوین عربی غیرمرسوم در گفتار فارسی استفاده نکن و تلفظ ایرانی را حفظ کن (مثلاً «سِپِهر» نه «سَپَهر»، «گُزارِش» نه «گَزارِش»).
4. فقط خود متن اعراب‌گذاری‌شده را بدون هیچ توضیح اضافه خروجی بده.

متن:
${phoneticBaseText}`,
            },
          ],
        },
      ],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        abortSignal: controller.signal,
      },
    });
    const out = (response.text || '').trim().replace(/^["«]|["»]$/g, '');
    if (out && out.length >= Math.floor(phoneticBaseText.length * 0.65)) {
      return out;
    }
    return phoneticBaseText;
  } catch {
    return phoneticBaseText;
  } finally {
    clearTimeout(timeout);
  }
}

async function generateAssistantSpeech(params: {
  text: string;
  portalMode?: 'citizen' | 'officer';
}): Promise<{ audioBase64: string; mimeType: string; spokenText: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'کلید دسترسی سرویس هوش مصنوعی (GEMINI_API_KEY) در تنظیمات محیطی سرور تعریف نشده است.'
    );
  }

  const spokenText = cleanPersianDisplayText(params.text);
  if (!spokenText) {
    throw new Error('متن معتبری برای تبدیل به گفتار ارسال نشده است.');
  }

  const phoneticBase = preparePersianTextForSpeech(spokenText);

  const diacritizeClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const ttsInputText = await diacritizePersianForSpeech(diacritizeClient, phoneticBase);

  const isOfficer = params.portalMode === 'officer';
  const voiceName = 'Charon';
  const styleDescription = isOfficer
    ? 'Speak standard native Iranian Tehran Persian (Farsi) in a formal, calm, authoritative male police officer voice. Follow every Persian vowel diacritic (َ ِ ُ ّ) and Persian ezafe (-e) accurately with clear consonant articulation and natural pauses at commas—never use an Arabic accent.'
    : 'Speak standard native Iranian Tehran Persian (Farsi) in a warm, respectful, clear male Iranian police guide voice. Follow every Persian vowel diacritic (َ ِ ُ ّ) and Persian ezafe (-e) accurately with natural Iranian intonation and pauses at commas—never use an Arabic accent.';

  const attempts: Array<{
    apiVersion?: string;
    model: string;
    includeMetadata: boolean;
    includeSpeechConfig: boolean;
  }> = [
    {
      apiVersion: 'v1beta',
      model: 'gemini-3.8-flash-lite-tts',
      includeMetadata: true,
      includeSpeechConfig: true,
    },
    {
      apiVersion: 'v1alpha',
      model: 'gemini-3.8-flash-lite-tts',
      includeMetadata: true,
      includeSpeechConfig: true,
    },
    {
      apiVersion: 'v1beta',
      model: 'gemini-3.8-flash-lite-tts',
      includeMetadata: false,
      includeSpeechConfig: true,
    },
    {
      apiVersion: 'v1alpha',
      model: 'gemini-3.8-flash-lite-tts',
      includeMetadata: false,
      includeSpeechConfig: false,
    },
    {
      apiVersion: 'v1beta',
      model: 'gemini-3.8-flash-tts',
      includeMetadata: false,
      includeSpeechConfig: true,
    },
  ];

  let lastError: unknown;
  for (const cfg of attempts) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        ...(cfg.apiVersion ? { apiVersion: cfg.apiVersion } : {}),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await withTransientRetry(() =>
        ai.models.generateContent({
          model: cfg.model,
          contents: [
            {
              role: 'user',
              parts: [
                cfg.includeMetadata
                  ? {
                      text: ttsInputText,
                      speechMetadata: {
                        style: styleDescription,
                      },
                    }
                  : {
                      text: `${styleDescription}\n${ttsInputText}`,
                    },
              ],
            },
          ],
          config: cfg.includeSpeechConfig
            ? {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName },
                  },
                },
              }
            : {
                responseModalities: ['AUDIO'],
              },
        })
      );

      const inlinePart = response.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData?.data
      )?.inlineData;

      if (inlinePart?.data) {
        return {
          audioBase64: inlinePart.data,
          mimeType: inlinePart.mimeType || 'audio/wav',
          spokenText,
          model: cfg.model,
        };
      }
    } catch (err) {
      lastError = err;
      const errStr = err instanceof Error ? err.message : String(err);
      console.error(`[TTS attempt ${cfg.apiVersion}/${cfg.model}] failed:`, errStr);
    }
  }

  if (lastError instanceof Error) {
    throw lastError;
  }
  throw new Error('خروجی صوتی از سرویس گفتار هوشمند دریافت نشد.');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  const sepehrDb = new SepehrServerDatabase(rootDir, process.env.SEPEHR_DB_FILE);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sepehr-officer-api' });
  });

  // Production-ready Sepehr & Attendance API routes (/api/v1)
  app.use('/api/v1', createSepehrApiRouter(sepehrDb));

  // Corner AI Officer Assistant endpoint
  app.post('/api/officer-assistant/chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: ChatMessageInput[];
        context?: AssistantContextInput;
      };

      const messages = Array.isArray(body?.messages)
        ? body.messages.filter(
            (m) =>
              m &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.text === 'string' &&
              m.text.trim().length > 0
          )
        : [];

      if (messages.length === 0) {
        res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
        return;
      }

      const result = await generateOfficerAssistantReply({
        messages: messages.slice(-12),
        context: body?.context || {},
      });

      res.json(result);
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'خطا در برقراری ارتباط با سرویس دستیار هوشمند.';
      const status =
        errMsg.includes('GEMINI_API_KEY') || errMsg.includes('API_KEY_INVALID')
          ? 503
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // Speaking Avatar TTS endpoint (Gemini 3.8 Flash Lite TTS -> audio/wav)
  app.post('/api/officer-assistant/tts', async (req, res) => {
    try {
      const body = req.body as {
        text?: string;
        portalMode?: 'citizen' | 'officer';
      };

      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (!text) {
        res.status(400).json({ error: 'متن پیام برای تبدیل به گفتار خالی است.' });
        return;
      }

      const result = await generateAssistantSpeech({
        text,
        portalMode: body?.portalMode === 'officer' ? 'officer' : 'citizen',
      });

      res.json(result);
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'خطا در تولید صدای سروان ایرانی.';
      const status =
        errMsg.includes('GEMINI_API_KEY') || errMsg.includes('API_KEY_INVALID')
          ? 503
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // Structured JSON 404 for unknown /api/* routes before SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'مسیر API مورد نظر یافت نشد.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(rootDir, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sepehr server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
