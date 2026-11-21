import React, { useState } from 'react';
import {
  Award,
  Ban,
  CheckCircle2,
  Edit3,
  MessageSquareHeart,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { CaseSurveyResponse } from '../types/sepehr';
import { getSystemDatePersian, getSystemTimePersian } from '../utils/dateTime';

export type CaseSurveyVariant = 'closed' | 'withdrawn' | 'active_progress' | 'certificate';
export type ActiveSurveyStageKind = 'pending_station' | 'returned_question' | 'in_progress';

interface CaseSatisfactionSurveyProps {
  variant?: CaseSurveyVariant;
  activeStageKind?: ActiveSurveyStageKind;
  caseTitle: string;
  station: string;
  trackingCode: string;
  /** Optional contextual subject (e.g., certificate title or current unit name) */
  subjectName?: string;
  existingSurvey?: CaseSurveyResponse;
  /** Compact inline layout (great for active cases and certificate cards) */
  compact?: boolean;
  /** Allow the user to dismiss/hide this optional survey for now */
  dismissible?: boolean;
  onSubmit: (response: CaseSurveyResponse) => void;
}

interface EmojiOption {
  rating: 1 | 2 | 3 | 4 | 5;
  emoji: string;
  label: string;
  activeCls: string;
}

const EMOJI_OPTIONS: EmojiOption[] = [
  {
    rating: 5,
    emoji: '🤩',
    label: 'خیلی راضی',
    activeCls: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200',
  },
  {
    rating: 4,
    emoji: '🙂',
    label: 'راضی',
    activeCls: 'border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-200',
  },
  {
    rating: 3,
    emoji: '😐',
    label: 'معمولی',
    activeCls: 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-200',
  },
  {
    rating: 2,
    emoji: '🙁',
    label: 'ناراضی',
    activeCls: 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-200',
  },
  {
    rating: 1,
    emoji: '😠',
    label: 'خیلی ناراضی',
    activeCls: 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-200',
  },
];

interface VariantCopyConfig {
  heading: string;
  question: string;
  secondQuestionLabel: string;
  commentPlaceholder: string;
  stageContext: string;
  containerCls: string;
  iconBgCls: string;
  badgeCls: string;
  submitBtnCls: string;
  activeTagCls: string;
  showCommentField: boolean;
}

function getVariantCopy(
  variant: CaseSurveyVariant,
  activeStageKind: ActiveSurveyStageKind,
  caseTitle: string,
  station: string,
  subjectName?: string
): VariantCopyConfig {
  if (variant === 'withdrawn') {
    return {
      heading: 'نظرسنجی کوتاه درباره انصراف از پرونده',
      question: `تجربه شما از خدمات کلانتری مجازی (سپهر) تا پیش از انصراف از «${caseTitle}» چطور بود؟`,
      secondQuestionLabel: 'سوال ۲ (اختیاری) — دلیل اصلی انصراف شما کدام بود؟',
      commentPlaceholder: 'اگر پیشنهادی برای بهبود روند دارید بنویسید (اختیاری)...',
      stageContext: 'انصراف از پرونده',
      containerCls: 'border-rose-200 bg-gradient-to-l from-rose-50/70 via-white to-amber-50/40',
      iconBgCls: 'bg-rose-600 text-white',
      badgeCls: 'border-rose-200 bg-white text-rose-700',
      submitBtnCls: 'bg-rose-600 hover:bg-rose-700',
      activeTagCls: 'border-rose-600 bg-rose-600 text-white',
      showCommentField: true,
    };
  }

  if (variant === 'certificate') {
    const certName = subjectName || 'این گواهی';
    return {
      heading: 'نظرسنجی کوتاه درباره این گواهی',
      question: `از سرعت و کیفیت صدور «${certName}» چقدر راضی بودید؟`,
      secondQuestionLabel: 'سوال ۲ (اختیاری) — کدام مورد برایتان مهم‌تر بود؟',
      commentPlaceholder: 'نکته کوتاه درباره این گواهی (اختیاری)...',
      stageContext: `صدور گواهی: ${certName}`,
      containerCls: 'border-teal-200 bg-gradient-to-l from-teal-50/70 via-white to-emerald-50/50',
      iconBgCls: 'bg-teal-600 text-white',
      badgeCls: 'border-teal-200 bg-white text-teal-700',
      submitBtnCls: 'bg-teal-600 hover:bg-teal-700',
      activeTagCls: 'border-teal-600 bg-teal-600 text-white',
      showCommentField: false,
    };
  }

  if (variant === 'active_progress') {
    if (activeStageKind === 'pending_station') {
      return {
        heading: 'نظرسنجی سریع در حین روند پرونده',
        question: `ثبت اولیه پرونده «${caseTitle}» در کلانتری مجازی (سپهر) چقدر برایتان ساده و روان بود؟`,
        secondQuestionLabel: 'سوال ۲ (اختیاری) — کدام بخش بیشتر به چشم آمد؟',
        commentPlaceholder: '',
        stageContext: 'ثبت اولیه و انتظار تایید کلانتری',
        containerCls: 'border-sky-200 bg-gradient-to-l from-sky-50/70 via-white to-blue-50/40',
        iconBgCls: 'bg-sky-600 text-white',
        badgeCls: 'border-sky-200 bg-white text-sky-700',
        submitBtnCls: 'bg-sky-600 hover:bg-sky-700',
        activeTagCls: 'border-sky-600 bg-sky-600 text-white',
        showCommentField: false,
      };
    }

    if (activeStageKind === 'returned_question') {
      return {
        heading: 'نظرسنجی سریع در حین روند پرونده',
        question: `درخواست تکمیلی ارسال‌شده از سوی ${station} چقدر برایتان واضح و قابل فهم بود؟`,
        secondQuestionLabel: 'سوال ۲ (اختیاری) — نظر شما درباره این مرحله:',
        commentPlaceholder: '',
        stageContext: 'برگشت پرونده برای سوال تکمیلی',
        containerCls: 'border-amber-200 bg-gradient-to-l from-amber-50/70 via-white to-sky-50/40',
        iconBgCls: 'bg-amber-600 text-white',
        badgeCls: 'border-amber-200 bg-white text-amber-800',
        submitBtnCls: 'bg-amber-600 hover:bg-amber-700',
        activeTagCls: 'border-amber-600 bg-amber-600 text-white',
        showCommentField: false,
      };
    }

    return {
      heading: 'نظرسنجی سریع در حین روند پرونده',
      question: `تا این مرحله از شفافیت روند و اطلاع‌رسانی پرونده در «${subjectName || station}» چقدر راضی هستید؟`,
      secondQuestionLabel: 'سوال ۲ (اختیاری) — مهم‌ترین نکته تا این مرحله:',
      commentPlaceholder: '',
      stageContext: `در حال رسیدگی (${subjectName || station})`,
      containerCls: 'border-blue-200 bg-gradient-to-l from-blue-50/70 via-white to-indigo-50/40',
      iconBgCls: 'bg-blue-600 text-white',
      badgeCls: 'border-blue-200 bg-white text-blue-700',
      submitBtnCls: 'bg-blue-600 hover:bg-blue-700',
      activeTagCls: 'border-blue-600 bg-blue-600 text-white',
      showCommentField: false,
    };
  }

  // Default: 'closed'
  return {
    heading: 'نظرسنجی کوتاه پایان پرونده',
    question: `از روند رسیدگی به «${caseTitle}» در ${station} چقدر راضی بودید؟`,
    secondQuestionLabel: 'سوال ۲ (اختیاری) — مهم‌ترین دلیل انتخاب شما:',
    commentPlaceholder: 'پیشنهاد یا نکته کوتاه شما درباره این پرونده (اختیاری)...',
    stageContext: 'اتمام و مختومه شدن پرونده',
    containerCls: 'border-indigo-200 bg-gradient-to-l from-indigo-50/70 via-white to-sky-50/60',
    iconBgCls: 'bg-indigo-600 text-white',
    badgeCls: 'border-indigo-200 bg-white text-indigo-700',
    submitBtnCls: 'bg-indigo-600 hover:bg-indigo-700',
    activeTagCls: 'border-indigo-600 bg-indigo-600 text-white',
    showCommentField: true,
  };
}

function getQuickTags(
  variant: CaseSurveyVariant,
  activeStageKind: ActiveSurveyStageKind,
  rating: 1 | 2 | 3 | 4 | 5
): string[] {
  if (variant === 'withdrawn') {
    return [
      '✅ حل شدن مشکل / پیدا شدن مال',
      '🤝 سازش و رضایت طرفین',
      '⏱️ طولانی شدن زمان رسیدگی',
      '📝 ثبت اشتباه یا تغییر نظر',
      '🏛️ پیگیری از مسیر دیگر',
    ];
  }

  if (variant === 'certificate') {
    if (rating >= 4) {
      return [
        '⚡ صدور سریع بدون مراجعه حضوری',
        '📄 پذیرش راحت در مرجع مقصد',
        '📲 دانلود و چاپ آسان PDF',
        '✅ اطلاعات دقیق و کامل گواهی',
      ];
    }
    return [
      '⏳ تاخیر در تایید کلانتری',
      '🏛️ سخت‌گیری مرجع پذیرنده',
      '📋 نیاز به اصلاح متن گواهی',
      '❓ راهنمایی بیشتر برای استفاده',
    ];
  }

  if (variant === 'active_progress') {
    if (activeStageKind === 'pending_station') {
      return [
        '✨ فرم ساده و قابل فهم',
        '⚡ سرعت بالای ثبت',
        '🗺️ تشخیص درست کلانتری محدوده',
        '🤔 برخی سوال‌ها نیاز به توضیح داشت',
      ];
    }
    if (activeStageKind === 'returned_question') {
      return [
        '✅ سوال کاملاً واضح بود',
        '📲 اطلاع‌رسانی به‌موقع انجام شد',
        '⚡ پاسخگویی آسان بود',
        '❓ متن سوال کمی مبهم بود',
      ];
    }
    if (rating >= 4) {
      return [
        '📊 شفافیت خوب روند پرونده',
        '🔔 اطلاع‌رسانی به‌موقع',
        '⏱️ سرعت مناسب تا این مرحله',
        '📱 پیگیری راحت در سپهر',
      ];
    }
    return [
      '⏳ انتظار برای مرحله بعد طولانی است',
      '❓ نیاز به توضیح بیشتر درباره اقدام بعدی',
      '🔔 اطلاع‌رسانی کمتر از انتظار بود',
      '🏛️ نیاز به هماهنگی بیشتر کلانتری',
    ];
  }

  // 'closed'
  if (rating >= 4) {
    return [
      '⚡ سرعت رسیدگی خوب',
      '🤝 برخورد محترمانه',
      '📱 پیگیری آسان در سپهر',
      '📄 صدور سریع گواهی',
      '🎯 نتیجه رضایت‌بخش',
    ];
  }
  if (rating === 3) {
    return [
      '⏱️ زمان رسیدگی قابل بهبود',
      '🔔 نیاز به اطلاع‌رسانی بیشتر',
      '📱 سادگی کار با سامانه',
      '🏛️ هماهنگی بهتر در کلانتری',
    ];
  }
  return [
    '🐢 طولانی شدن روند',
    '🗣️ ضعف در پاسخگویی',
    '🔄 مراجعه حضوری اضافی',
    '❓ شفاف نبودن مراحل',
  ];
}

export const CaseSatisfactionSurvey: React.FC<CaseSatisfactionSurveyProps> = ({
  variant = 'closed',
  activeStageKind = 'in_progress',
  caseTitle,
  station,
  trackingCode,
  subjectName,
  existingSurvey,
  compact = false,
  dismissible = false,
  onSubmit,
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [editing, setEditing] = useState<boolean>(!existingSurvey);
  const [selectedRating, setSelectedRating] = useState<1 | 2 | 3 | 4 | 5 | null>(
    existingSurvey?.rating ?? null
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(existingSurvey?.quickTags ?? []);
  const [comment, setComment] = useState<string>(existingSurvey?.comment ?? '');

  const copy = getVariantCopy(variant, activeStageKind, caseTitle, station, subjectName);
  const activeOption = EMOJI_OPTIONS.find((opt) => opt.rating === selectedRating) || null;
  const availableTags = selectedRating
    ? getQuickTags(variant, activeStageKind, selectedRating)
    : [];

  const handleSelectEmoji = (rating: 1 | 2 | 3 | 4 | 5) => {
    setSelectedRating(rating);
    const nextAllowed = getQuickTags(variant, activeStageKind, rating);
    setSelectedTags((prev) => prev.filter((t) => nextAllowed.includes(t)));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOption) return;
    onSubmit({
      rating: activeOption.rating,
      emoji: activeOption.emoji,
      ratingLabel: activeOption.label,
      quickTags: selectedTags,
      comment: comment.trim() || undefined,
      submittedAt: `${getSystemDatePersian()} · ${getSystemTimePersian()}`,
      stageContext: copy.stageContext,
    });
    setEditing(false);
  };

  const renderVariantIcon = () => {
    if (variant === 'withdrawn') return <Ban className="h-3.5 w-3.5" />;
    if (variant === 'certificate') return <Award className="h-3.5 w-3.5" />;
    if (variant === 'active_progress') return <Sparkles className="h-3.5 w-3.5" />;
    return <MessageSquareHeart className="h-4 w-4" />;
  };

  // Optional dismissed state (can be reopened with 1 click if desired)
  if (dismissed && !existingSurvey) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500">
        <span>{copy.heading} بسته شد.</span>
        <button
          type="button"
          onClick={() => setDismissed(false)}
          className="font-bold text-blue-700 hover:underline"
        >
          شرکت در نظرسنجی
        </button>
      </div>
    );
  }

  // Submitted thank-you view
  if (existingSurvey && !editing) {
    return (
      <div
        className={`rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50/90 via-white to-teal-50/70 shadow-2xs ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div
              className={`flex shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white shadow-2xs ${
                compact ? 'h-9 w-9 text-xl' : 'h-11 w-11 text-2xl'
              }`}
            >
              {existingSurvey.emoji}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    {variant === 'certificate'
                      ? 'نظر شما برای این گواهی ثبت شد'
                      : variant === 'active_progress'
                      ? 'بازخورد شما در حین روند پرونده ثبت شد'
                      : variant === 'withdrawn'
                      ? 'نظر شما درباره انصراف ثبت شد'
                      : 'نظر شما برای این پرونده ثبت شد'}
                  </span>
                </span>
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                  {existingSurvey.ratingLabel}
                </span>
              </div>

              {!compact && (
                <p className="text-[11px] text-slate-600">
                  سپاس از همراهی شما؛ دیدگاه شما به بهبود خدمات کلانتری مجازی (سپهر) کمک می‌کند.
                </p>
              )}

              {existingSurvey.quickTags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {existingSurvey.quickTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {existingSurvey.comment && (
                <div className="mt-1 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-700">
                  «{existingSurvey.comment}»
                </div>
              )}

              <div className="tabular-nums text-[10px] font-medium text-slate-400">
                ثبت‌شده در {existingSurvey.submittedAt}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedRating(existingSurvey.rating);
              setSelectedTags(existingSurvey.quickTags);
              setComment(existingSurvey.comment || '');
              setEditing(true);
            }}
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            <Edit3 className="h-3 w-3" />
            <span>ویرایش</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-3 rounded-2xl border shadow-2xs ${copy.containerCls} ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <div
            className={`mt-0.5 flex shrink-0 items-center justify-center rounded-xl ${copy.iconBgCls} ${
              compact ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            {renderVariantIcon()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-xs font-extrabold text-slate-900">{copy.heading}</h4>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${copy.badgeCls}`}
              >
                ۱ تا ۲ سوال کوتاه
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-700">{copy.question}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!compact && (
            <span className="tabular-nums hidden rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 sm:inline-block">
              کد: {trackingCode}
            </span>
          )}
          {dismissible && !existingSurvey && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              title="بستن نظرسنجی"
              className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <span>بعداً</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Question 1: 5-Level Emoji Picker */}
      <div className="grid grid-cols-5 gap-1 sm:gap-2">
        {EMOJI_OPTIONS.map((opt) => {
          const isSelected = selectedRating === opt.rating;
          return (
            <button
              key={opt.rating}
              type="button"
              onClick={() => handleSelectEmoji(opt.rating)}
              aria-pressed={isSelected}
              className={`flex flex-col items-center justify-center rounded-xl border text-center transition duration-150 ${
                compact ? 'px-0.5 py-2 sm:px-1' : 'px-0.5 py-2 sm:px-1.5 sm:py-2.5'
              } ${
                isSelected
                  ? `${opt.activeCls} -translate-y-0.5 shadow-xs`
                  : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/20'
              }`}
            >
              <span
                className={`leading-none transition-transform ${
                  compact ? 'text-xl sm:text-2xl' : 'text-xl sm:text-[26px]'
                } ${isSelected ? 'scale-110' : ''}`}
                role="img"
                aria-label={opt.label}
              >
                {opt.emoji}
              </span>
              <span className="mt-1 text-[9.5px] font-extrabold leading-tight sm:text-[11px]">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Question 2 (Optional quick tags + submit, revealed once an emoji is picked) */}
      {selectedRating && (
        <div className="space-y-2.5 border-t border-slate-200/70 pt-2.5">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-700">{copy.secondQuestionLabel}</div>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const chosen = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                      chosen
                        ? `${copy.activeTagCls} shadow-2xs`
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {copy.showCommentField ? (
              <input
                type="text"
                maxLength={180}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={copy.commentPlaceholder}
                className="h-9.5 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            ) : (
              <div className="flex-1 text-[10px] text-slate-500">
                می‌توانید فقط با همین اموجی یا به همراه گزینه‌های بالا نظرتان را ثبت کنید.
              </div>
            )}
            <div className="flex items-center gap-2">
              {existingSurvey && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  انصراف
                </button>
              )}
              <button
                type="submit"
                className={`inline-flex h-9.5 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-2xs transition sm:flex-initial ${copy.submitBtnCls}`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>ثبت نظر من</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
