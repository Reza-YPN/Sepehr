import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { AssistantChatMessage, AssistantContextPayload } from '../types/sepehr';
import {
  getContextualSuggestions,
  sendAssistantMessage,
  synthesizeAssistantSpeech,
} from '../services/aiAssistantService';
import { getSystemTimePersian } from '../utils/dateTime';
import { SpeakingAvatarPortrait } from './SpeakingAvatarPortrait';

interface OfficerAiChatbotProps {
  context: AssistantContextPayload;
}

type ActivePanel = null | 'chat' | 'avatar';

export const OfficerAiChatbot: React.FC<OfficerAiChatbotProps> = ({ context }) => {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [isDockExpanded, setIsDockExpanded] = useState(false);
  const [isDockHovered, setIsDockHovered] = useState(false);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  // Speaking Avatar state
  const [avatarQuestionInput, setAvatarQuestionInput] = useState('');
  const [avatarSubtitle, setAvatarSubtitle] = useState<string>('');
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechLevel, setSpeechLevel] = useState(0);
  const [lastSpokenAudio, setLastSpokenAudio] = useState<{
    audioBase64: string;
    mimeType: string;
    spokenText: string;
  } | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const htmlAudioUrlRef = useRef<string | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const speechTokenRef = useRef(0);

  const suggestions = useMemo(() => getContextualSuggestions(context), [context]);
  const isOfficerMode = context.portalMode === 'officer';

  useEffect(() => {
    if (activePanel === 'chat') {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activePanel, isLoading]);

  const unlockAudioContext = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const stopAvatarPlayback = useCallback(() => {
    speechTokenRef.current += 1;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore if already stopped
      }
      sourceNodeRef.current = null;
    }
    if (htmlAudioRef.current) {
      try {
        htmlAudioRef.current.onended = null;
        htmlAudioRef.current.onerror = null;
        htmlAudioRef.current.pause();
      } catch {
        // ignore
      }
      htmlAudioRef.current = null;
    }
    if (htmlAudioUrlRef.current) {
      URL.revokeObjectURL(htmlAudioUrlRef.current);
      htmlAudioUrlRef.current = null;
    }
    setIsSpeaking(false);
    setSpeechLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopAvatarPlayback();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAvatarPlayback]);

  const playWithHtmlAudioFallback = useCallback(
    async (bytes: Uint8Array<ArrayBuffer>, mimeType: string, token: number) => {
      const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      htmlAudioUrlRef.current = url;

      const audio = new Audio(url);
      htmlAudioRef.current = audio;

      const start = performance.now();
      setIsSpeaking(true);

      const animateFallback = (now: number) => {
        if (speechTokenRef.current !== token || audio.paused || audio.ended) return;
        const t = (now - start) * 0.011;
        const env = Math.max(
          0.08,
          Math.min(0.95, 0.42 + Math.sin(t) * 0.28 + Math.cos(t * 1.7) * 0.2)
        );
        setSpeechLevel(env);
        rafIdRef.current = requestAnimationFrame(animateFallback);
      };

      audio.onended = () => {
        if (speechTokenRef.current !== token) return;
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        if (htmlAudioUrlRef.current) {
          URL.revokeObjectURL(htmlAudioUrlRef.current);
          htmlAudioUrlRef.current = null;
        }
        htmlAudioRef.current = null;
        setIsSpeaking(false);
        setSpeechLevel(0);
      };

      audio.onerror = () => {
        if (speechTokenRef.current !== token) return;
        stopAvatarPlayback();
        setAvatarError('پخش صوت در مرورگر با خطا مواجه شد.');
      };

      rafIdRef.current = requestAnimationFrame(animateFallback);
      await audio.play();
    },
    [stopAvatarPlayback]
  );

  const playBase64WavWithLipSync = useCallback(
    async (audioBase64: string, mimeType: string, token: number) => {
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(new ArrayBuffer(binary.length));
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }

      const ctx = unlockAudioContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
          if (speechTokenRef.current !== token) return;

          const source = ctx.createBufferSource();
          source.buffer = decoded;

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          const sampleBuf = new Uint8Array(analyser.fftSize);

          source.connect(analyser);
          analyser.connect(ctx.destination);
          sourceNodeRef.current = source;

          let smoothedLevel = 0;
          setIsSpeaking(true);

          const updateLip = () => {
            if (speechTokenRef.current !== token) return;
            analyser.getByteTimeDomainData(sampleBuf);
            let sumSq = 0;
            for (let i = 0; i < sampleBuf.length; i += 1) {
              const norm = (sampleBuf[i] - 128) / 128;
              sumSq += norm * norm;
            }
            const rms = Math.sqrt(sumSq / sampleBuf.length);
            const target = Math.min(1, Math.max(0, (rms - 0.01) * 5.6));
            smoothedLevel = smoothedLevel * 0.42 + target * 0.58;
            setSpeechLevel(smoothedLevel);
            rafIdRef.current = requestAnimationFrame(updateLip);
          };

          rafIdRef.current = requestAnimationFrame(updateLip);

          source.onended = () => {
            if (speechTokenRef.current !== token) return;
            if (rafIdRef.current !== null) {
              cancelAnimationFrame(rafIdRef.current);
              rafIdRef.current = null;
            }
            sourceNodeRef.current = null;
            setIsSpeaking(false);
            setSpeechLevel(0);
          };

          source.start(0);
          return;
        } catch {
          // Fall back to standard HTMLAudioElement playback below
        }
      }

      await playWithHtmlAudioFallback(bytes, mimeType, token);
    },
    [playWithHtmlAudioFallback, unlockAudioContext]
  );

  const speakTextWithAvatar = useCallback(
    async (textToSpeak: string) => {
      const clean = textToSpeak.trim();
      if (!clean) return;

      unlockAudioContext();
      stopAvatarPlayback();
      const currentToken = speechTokenRef.current;

      setActivePanel('avatar');
      setAvatarError(null);
      setAvatarSubtitle(clean);
      setIsAvatarBusy(true);

      try {
        const tts = await synthesizeAssistantSpeech(clean, context.portalMode);
        if (speechTokenRef.current !== currentToken) return;

        setAvatarSubtitle(tts.spokenText);
        setLastSpokenAudio({
          audioBase64: tts.audioBase64,
          mimeType: tts.mimeType,
          spokenText: tts.spokenText,
        });
        setIsAvatarBusy(false);

        await playBase64WavWithLipSync(tts.audioBase64, tts.mimeType, currentToken);
      } catch (err) {
        if (speechTokenRef.current !== currentToken) return;
        setIsAvatarBusy(false);
        setIsSpeaking(false);
        setSpeechLevel(0);
        setAvatarError(
          err instanceof Error
            ? err.message
            : 'در تولید یا پخش صدای آواتار خطایی رخ داد.'
        );
      }
    },
    [context.portalMode, playBase64WavWithLipSync, stopAvatarPlayback, unlockAudioContext]
  );

  const askAndSpeakWithAvatar = useCallback(
    async (promptText: string) => {
      const cleanPrompt = promptText.trim();
      if (!cleanPrompt) return;

      unlockAudioContext();
      stopAvatarPlayback();
      const currentToken = speechTokenRef.current;

      setActivePanel('avatar');
      setAvatarError(null);
      setAvatarSubtitle('در حال بررسی متن صفحه و آماده‌سازی پاسخ گفتاری...');
      setIsAvatarBusy(true);

      try {
        const chatRes = await sendAssistantMessage(
          [
            {
              role: 'user',
              text: `${cleanPrompt}\n(لطفاً پاسخ را بسیار کوتاه، روان و مناسب خواندن صوتی در ۲ تا ۳ جمله بنویس.)`,
            },
          ],
          context
        );
        if (speechTokenRef.current !== currentToken) return;

        const reply = chatRes.reply.trim();
        setAvatarSubtitle(reply);

        const tts = await synthesizeAssistantSpeech(reply, context.portalMode);
        if (speechTokenRef.current !== currentToken) return;

        setAvatarSubtitle(tts.spokenText);
        setLastSpokenAudio({
          audioBase64: tts.audioBase64,
          mimeType: tts.mimeType,
          spokenText: tts.spokenText,
        });
        setIsAvatarBusy(false);

        await playBase64WavWithLipSync(tts.audioBase64, tts.mimeType, currentToken);
      } catch (err) {
        if (speechTokenRef.current !== currentToken) return;
        setIsAvatarBusy(false);
        setIsSpeaking(false);
        setSpeechLevel(0);
        setAvatarError(
          err instanceof Error
            ? err.message
            : 'ارتباط با سرویس سروان ایرانی برقرار نشد.'
        );
      }
    },
    [context, playBase64WavWithLipSync, stopAvatarPlayback, unlockAudioContext]
  );

  const handleOpenAvatarPanel = () => {
    unlockAudioContext();
    if (activePanel === 'avatar') {
      stopAvatarPlayback();
      setActivePanel(null);
      return;
    }
    setActivePanel('avatar');
    if (!lastSpokenAudio && !isAvatarBusy && !isSpeaking) {
      const introText = isOfficerMode
        ? context.selectedCaseTrackingCode
          ? `سلام همکار گرامی؛ من سروان ایرانی هستم. پرونده ${context.selectedCaseTrackingCode} با موضوع ${context.activeCaseTitle || 'جاری'} آماده بررسی است.`
          : `سلام همکار گرامی؛ من سروان ایرانی هستم و در کارتابل ${context.officerRole || 'مأمور کلانتری'} در خدمت شما هستم.`
        : context.activeCaseTitle
        ? `سلام؛ من سروان ایرانی هستم و در سامانه سپهر راهنمای مرحله ${context.activeCaseTitle} هستم.`
        : 'سلام؛ من سروان ایرانی، سخنگوی سامانه کلانتری مجازی سپهر هستم و آماده راهنمایی شما هستم.';
      void speakTextWithAvatar(introText);
    }
  };

  const handleReplayLastAudio = async () => {
    if (!lastSpokenAudio) return;
    unlockAudioContext();
    stopAvatarPlayback();
    const token = speechTokenRef.current;
    setAvatarError(null);
    setAvatarSubtitle(lastSpokenAudio.spokenText);
    try {
      await playBase64WavWithLipSync(
        lastSpokenAudio.audioBase64,
        lastSpokenAudio.mimeType,
        token
      );
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : 'امکان پخش مجدد صدا وجود ندارد.'
      );
    }
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? inputText).trim();
    if (!text || isLoading) return;

    const nowTime = getSystemTimePersian();
    const userMsg: AssistantChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: nowTime,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!rawText) setInputText('');
    setIsLoading(true);
    setLastFailedPrompt(null);

    try {
      const apiPayloadMessages = nextHistory
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await sendAssistantMessage(apiPayloadMessages, context);

      const botMsg: AssistantChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        timestamp: getSystemTimePersian(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'ارتباط با دستیار هوشمند برقرار نشد. لطفاً مجدداً تلاش کنید.';
      setLastFailedPrompt(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errText,
          timestamp: getSystemTimePersian(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([]);
    setLastFailedPrompt(null);
  };

  const handleSendRef = useRef(handleSend);
  handleSendRef.current = handleSend;

  useEffect(() => {
    const onAskEvent = (event: Event) => {
      const custom = event as CustomEvent<{ prompt?: string }>;
      const prompt = custom.detail?.prompt?.trim();
      setIsDockExpanded(true);
      setActivePanel('chat');
      if (prompt) {
        void handleSendRef.current(prompt);
      }
    };
    window.addEventListener('sepehr:ask-officer-ai', onAskEvent as EventListener);
    return () => {
      window.removeEventListener('sepehr:ask-officer-ai', onAskEvent as EventListener);
    };
  }, []);

  // Auto-collapse dock after 5 seconds when no panel is open and pointer isn't hovering
  useEffect(() => {
    if (!isDockExpanded || activePanel !== null || isDockHovered) return;
    const timer = window.setTimeout(() => {
      setIsDockExpanded(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isDockExpanded, activePanel, isDockHovered]);

  // Bottom offset clears mobile 56px bottom nav bar when in simple mode
  const cornerPositionCls =
    context.uiMode === 'simple'
      ? 'bottom-[72px] left-3.5 md:bottom-5 md:left-5'
      : 'bottom-4 left-4 sm:bottom-5 sm:left-5';

  const contextSubtitle = isOfficerMode
    ? context.selectedCaseTrackingCode
      ? `پرونده ${context.selectedCaseTrackingCode}`
      : `${context.officerRole || 'کارتابل مأمور'} · ${context.officerStation || 'کلانتری'}`
    : context.activeCaseTitle
    ? `${context.activeCaseTitle}${context.wizardStep ? ` · گام ${context.wizardStep}` : ''}`
    : 'راهنمای هوشمند مراحل و مدارک سپهر';

  const currentScreenSummaryPrompt = isOfficerMode
    ? context.selectedCaseTrackingCode
      ? `پرونده ${context.selectedCaseTrackingCode} با موضوع «${context.activeCaseTitle || 'پرونده کلانتری'}» انتخاب شده است. به‌عنوان راهنمای ${context.officerRole || 'مأمور کلانتری'} خیلی کوتاه بگو در این مرحله چه اقدام کلیدی مهم‌تر است.`
      : `مأمور الان در کارتابل «${context.officerRole || 'افسر ارجاع'}» است. خیلی کوتاه توضیح بده وظیفه اصلی او در این صفحه چیست.`
    : context.activeCaseTitle
    ? `کاربر در حال ثبت «${context.activeCaseTitle}» در گام ${context.wizardStep || 1} سامانه سپهر است. خیلی کوتاه و صمیمی راهنمایی کن این گام چه کاربردی دارد.`
    : 'کاربر در سامانه کلانتری مجازی سپهر است. خیلی کوتاه توضیح بده از این سامانه چه خدماتی می‌تواند بگیرد.';

  return (
    <div
      className={`no-print fixed z-40 flex flex-col items-end ${cornerPositionCls}`}
      dir="rtl"
      onMouseEnter={() => setIsDockHovered(true)}
      onMouseLeave={() => setIsDockHovered(false)}
    >
      {/* PANEL A: COMPACT SPEAKING AVATAR MINI-CARD */}
      {activePanel === 'avatar' && (
        <section
          aria-label="سروان ایرانی"
          className="sepehr-modal-pop mb-3 flex w-[300px] max-w-[calc(100vw-1.75rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Compact Header */}
          <div
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-white ${
              isOfficerMode
                ? 'bg-gradient-to-l from-slate-900 to-slate-800'
                : 'bg-gradient-to-l from-[#1E40AF] to-[#2563EB]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Volume2 className="h-4 w-4 shrink-0 text-blue-200" />
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold">سروان ایرانی</div>
                <div className="truncate text-[10px] text-slate-200">{contextSubtitle}</div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setActivePanel('chat')}
                title="باز کردن گفتگوی متنی"
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-white/15 px-2 text-[10px] font-bold text-white hover:bg-white/25"
              >
                <MessageSquareText className="h-3 w-3" />
                <span>چت</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAvatarPlayback();
                  setActivePanel(null);
                }}
                aria-label="بستن پنجره سروان ایرانی"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Portrait Stage (Photo-frame size) */}
          <div className="flex flex-col items-center bg-gradient-to-b from-slate-50 to-white px-4 pt-4 pb-3">
            <SpeakingAvatarPortrait
              variant={isOfficerMode ? 'officer' : 'citizen'}
              speechLevel={speechLevel}
              isSpeaking={isSpeaking}
              isLoading={isAvatarBusy}
              size="lg"
            />

            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold">
              {isAvatarBusy ? (
                <span className="inline-flex items-center gap-1.5 text-blue-700">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>در حال تولید صدا...</span>
                </span>
              ) : isSpeaking ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-500" />
                  <span>در حال صحبت کردن</span>
                </span>
              ) : (
                <span className="text-slate-500">
                  {isOfficerMode ? 'سخنگو و راهنمای کلانتری' : 'سخنگوی سامانه سپهر'}
                </span>
              )}
            </div>
          </div>

          {/* Live Subtitles / Spoken Script */}
          <div className="mx-3 mb-3 max-h-28 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-[11px] leading-relaxed text-slate-700">
            {avatarError ? (
              <div className="space-y-1.5 text-rose-700">
                <div className="flex items-center gap-1 font-bold">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{avatarError}</span>
                </div>
              </div>
            ) : (
              <p>{avatarSubtitle}</p>
            )}
          </div>

          {/* Quick Audio Action Controls */}
          <div className="flex items-center gap-1.5 px-3 pb-2.5">
            <button
              type="button"
              onClick={() => void askAndSpeakWithAvatar(currentScreenSummaryPrompt)}
              disabled={isAvatarBusy}
              className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] px-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#174CD0] disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>توضیح صوتی این صفحه</span>
            </button>

            {isSpeaking ? (
              <button
                type="button"
                onClick={stopAvatarPlayback}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 whitespace-nowrap"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>توقف</span>
              </button>
            ) : lastSpokenAudio ? (
              <button
                type="button"
                onClick={() => void handleReplayLastAudio()}
                disabled={isAvatarBusy}
                title="پخش مجدد"
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-blue-300 disabled:opacity-50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>تکرار</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void speakTextWithAvatar(avatarSubtitle)}
                disabled={isAvatarBusy || !avatarSubtitle}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-blue-300 disabled:opacity-50 whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>پخش</span>
              </button>
            )}
          </div>

          {/* Ask Avatar Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!avatarQuestionInput.trim() || isAvatarBusy) return;
              const q = avatarQuestionInput.trim();
              setAvatarQuestionInput('');
              void askAndSpeakWithAvatar(q);
            }}
            className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={avatarQuestionInput}
              onChange={(e) => setAvatarQuestionInput(e.target.value)}
              placeholder="سوال بنویسید تا سروان ایرانی پاسخ دهد..."
              disabled={isAvatarBusy}
              className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!avatarQuestionInput.trim() || isAvatarBusy}
              aria-label="پرسش صوتی از سروان ایرانی"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-blue-700 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* PANEL B: FULL TEXT CHATBOT POPOVER */}
      {activePanel === 'chat' && (
        <section
          aria-label="دستیار هوشمند کلانتری مجازی"
          className="sepehr-modal-pop mb-3 flex h-[470px] max-h-[72vh] w-[360px] max-w-[calc(100vw-1.75rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between gap-2 px-3.5 py-3 text-white ${
              isOfficerMode
                ? 'bg-gradient-to-l from-slate-900 to-slate-800'
                : 'bg-gradient-to-l from-[#1E40AF] to-[#2563EB]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                {isOfficerMode ? (
                  <ShieldCheck className="h-4.5 w-4.5" />
                ) : (
                  <Bot className="h-4.5 w-4.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold">
                  {isOfficerMode ? 'دستیار هوشمند مأمور' : 'دستیار هوشمند سپهر'}
                </div>
                <div className="tabular-nums truncate text-[10px] text-slate-200">
                  {contextSubtitle}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleOpenAvatarPanel}
                title="گفتگو با سروان ایرانی"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/15 px-2 text-[10px] font-bold text-white hover:bg-white/25"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>سروان ایرانی</span>
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="شروع گفتگوی جدید"
                  aria-label="شروع گفتگوی جدید"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                title="بستن دستیار"
                aria-label="بستن دستیار"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    <span>
                      {isOfficerMode
                        ? 'مشاور هوشمند بررسی پرونده کلانتری'
                        : 'راهنمای هوشمند سامانه سپهر'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    {isOfficerMode
                      ? 'پرسش خود را درباره جمع‌بندی خلاصه پرونده، تشخیص صلاحیت دوایر شش‌گانه کلانتری یا اقدامات اجرایی این مرحله بپرسید.'
                      : 'در هر صفحه یا مرحله از ثبت پرونده، می‌توانید سوال خود را درباره اطلاعات لازم و فرآیند بررسی کلانتری بپرسید.'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="px-0.5 text-[11px] font-bold text-slate-500">
                    پرسش‌های پیشنهادی متناسب با این صفحه:
                  </div>
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      disabled={isLoading}
                      className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-right text-[11px] font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-900 disabled:opacity-50"
                    >
                      <span className="leading-relaxed">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-start' : 'items-end'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'rounded-tr-sm bg-slate-900 text-white'
                        : msg.isError
                        ? 'rounded-tl-sm border border-rose-200 bg-rose-50 text-rose-900'
                        : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800 shadow-2xs'
                    }`}
                  >
                    {msg.isError && (
                      <div className="mb-1 flex items-center gap-1 font-bold text-rose-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>خطا در پاسخ‌گویی</span>
                      </div>
                    )}
                    {msg.text}
                    {msg.isError && lastFailedPrompt && (
                      <button
                        type="button"
                        onClick={() => handleSend(lastFailedPrompt)}
                        className="mt-2 block rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                      >
                        تلاش مجدد
                      </button>
                    )}
                    {msg.role === 'assistant' && !msg.isError && (
                      <div className="mt-2 flex justify-end border-t border-slate-100 pt-1.5">
                        <button
                          type="button"
                          onClick={() => void speakTextWithAvatar(msg.text)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 transition hover:bg-blue-100"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>پخش با صدای سروان ایرانی</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="tabular-nums mt-1 px-1 text-[10px] text-slate-400">
                    {msg.role === 'user' ? 'شما' : 'دستیار هوشمند'} · {msg.timestamp}
                  </span>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex items-end justify-end">
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 shadow-2xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  <span>در حال تحلیل زمینه و تنظیم پاسخ...</span>
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Quick Contextual Suggestions Strip when chat already started */}
          {messages.length > 0 && !isLoading && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-2.5 py-1.5">
              {suggestions.slice(0, 2).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="shrink-0 truncate max-w-[220px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isOfficerMode
                  ? 'پرسش تخصصی از دستیار مأمور...'
                  : 'سوال خود را درباره این مرحله بنویسید...'
              }
              disabled={isLoading}
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              aria-label="ارسال پیام"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-blue-700 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* COLLAPSED MINI LOGO OR EXPANDED DUAL TRIGGER DOCK */}
      {!isDockExpanded && activePanel === null ? (
        <button
          type="button"
          onClick={() => setIsDockExpanded(true)}
          aria-label="باز کردن دستیار هوشمند سروان سپهر"
          title="دستیار هوشمند سروان سپهر (سروان ایرانی)"
          className={`group relative flex h-14 w-14 items-center justify-center rounded-2xl border shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 ${
            isOfficerMode
              ? 'border-slate-700 bg-slate-900 text-white'
              : 'border-blue-600 bg-gradient-to-br from-[#1D5BF0] to-[#1E40AF] text-white'
          }`}
        >
          <SpeakingAvatarPortrait
            variant={isOfficerMode ? 'officer' : 'citizen'}
            speechLevel={speechLevel}
            isSpeaking={isSpeaking}
            isLoading={isAvatarBusy}
            size="sm"
          />
          <span
            className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 ring-2 ring-white"
            aria-hidden="true"
          >
            <Sparkles className="h-2.5 w-2.5 text-slate-900" />
          </span>
          <span className="pointer-events-none absolute -top-7 left-0 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-0.5 text-[10px] font-bold text-white opacity-0 shadow-sm transition group-hover:opacity-100">
            سروان سپهر · کلیک کنید
          </span>
        </button>
      ) : (
        <div
          className={`sepehr-modal-pop flex items-stretch overflow-hidden rounded-2xl border shadow-lg transition ${
            isOfficerMode
              ? 'border-slate-700 bg-slate-900 text-white'
              : 'border-blue-700 bg-[#1D5BF0] text-white'
          }`}
        >
          {/* Part 1: Text Assistant Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsDockExpanded(true);
              setActivePanel((p) => (p === 'chat' ? null : 'chat'));
            }}
            aria-expanded={activePanel === 'chat'}
            aria-label="دستیار هوشمند متنی"
            className={`flex min-h-[46px] items-center gap-2 px-3.5 py-2 text-xs font-extrabold transition active:scale-[0.98] whitespace-nowrap ${
              activePanel === 'chat'
                ? 'bg-white text-slate-900'
                : 'hover:bg-white/10'
            }`}
          >
            {activePanel === 'chat' ? (
              <X className="h-4 w-4 shrink-0" />
            ) : (
              <Bot className="h-4.5 w-4.5 shrink-0" />
            )}
            <span>{isOfficerMode ? 'دستیار هوشمند مأمور' : 'دستیار هوشمند'}</span>
          </button>

          <span
            aria-hidden="true"
            className={`w-px self-stretch ${
              activePanel ? 'bg-slate-200' : 'bg-white/20'
            }`}
          />

          {/* Part 2: Speaking Avatar Trigger (Sarvan Irani) */}
          <button
            type="button"
            onClick={() => {
              setIsDockExpanded(true);
              handleOpenAvatarPanel();
            }}
            aria-expanded={activePanel === 'avatar'}
            aria-label="سروان ایرانی"
            className={`relative flex min-h-[46px] items-center gap-2 px-3 py-1.5 text-xs font-extrabold transition active:scale-[0.98] whitespace-nowrap ${
              activePanel === 'avatar'
                ? 'bg-white text-slate-900'
                : 'hover:bg-white/10'
            }`}
          >
            <div className="relative flex items-center justify-center">
              <SpeakingAvatarPortrait
                variant={isOfficerMode ? 'officer' : 'citizen'}
                speechLevel={speechLevel}
                isSpeaking={isSpeaking}
                isLoading={isAvatarBusy}
                size="sm"
              />
              {isSpeaking && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
              )}
            </div>
            <span>سروان ایرانی</span>
          </button>

          {activePanel === null && (
            <>
              <span aria-hidden="true" className="w-px self-stretch bg-white/20" />
              <button
                type="button"
                onClick={() => setIsDockExpanded(false)}
                aria-label="جمع کردن نوار دستیار"
                title="جمع کردن نوار"
                className="flex min-h-[46px] items-center justify-center px-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
