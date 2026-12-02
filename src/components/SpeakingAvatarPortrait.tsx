import React from 'react';

interface SpeakingAvatarPortraitProps {
  /** Real-time normalized voice amplitude between 0 and 1 */
  speechLevel: number;
  isSpeaking: boolean;
  isLoading?: boolean;
  variant: 'officer' | 'citizen';
  size?: 'sm' | 'lg';
}

const OFFICER_AVATAR_SRC = '/assets/aistudio/IMG_20261127_095704_00850f15.jpg';

/**
 * آواتار پرتره افسر کلانتری با نمایشگر صوتی زنده و انیمیشن موج صدا هنگام صحبت کردن
 */
export const SpeakingAvatarPortrait: React.FC<SpeakingAvatarPortraitProps> = ({
  speechLevel,
  isSpeaking,
  isLoading = false,
  size = 'lg',
}) => {
  const openAmt = isSpeaking ? Math.max(0.15, Math.min(1, speechLevel)) : 0;
  const dimCls = size === 'sm' ? 'h-9 w-9' : 'h-36 w-36';

  const barMultipliers = [0.48, 0.82, 1.0, 0.76, 0.52];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full select-none ${dimCls}`}
    >
      {/* Google-Pro-inspired Blue-Spectrum Soft Rotating Ambient Glow */}
      <span
        aria-hidden="true"
        className={`sepehr-pro-ring-glow pointer-events-none absolute rounded-full transition-opacity duration-200 ${
          size === 'lg'
            ? isSpeaking
              ? '-inset-2.5 opacity-95'
              : '-inset-1.5 opacity-75'
            : isSpeaking
            ? '-inset-1 opacity-95'
            : '-inset-0.5 opacity-80'
        }`}
      />

      {/* Acoustic Expansion Waves while Captain Irani is Actively Speaking */}
      {size === 'lg' && isSpeaking && (
        <>
          <span
            className="pointer-events-none absolute -inset-3.5 rounded-full border-2 border-sky-400/50 transition-transform duration-150"
            style={{
              transform: `scale(${(1 + openAmt * 0.12).toFixed(3)})`,
              opacity: 0.4 + openAmt * 0.5,
            }}
          />
          <span className="pointer-events-none absolute -inset-5 rounded-full border border-blue-400/35 animate-ping" />
        </>
      )}

      {/* Rotating Blue-Spectrum Conic Border Frame (Stationary Inner Portrait) */}
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full shadow-sm transition-transform duration-200 ${
          size === 'lg' ? 'p-[3.5px]' : 'p-[2.5px]'
        } ${isSpeaking ? 'scale-[1.03]' : ''}`}
      >
        <span
          aria-hidden="true"
          className="sepehr-pro-ring-spin pointer-events-none absolute inset-0 rounded-full"
        />

        <div className="relative h-full w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/80">
          <img
            src={OFFICER_AVATAR_SRC}
            alt="سروان ایرانی — سخنگوی کلانتری"
            draggable={false}
            referrerPolicy="no-referrer"
            className="pointer-events-none h-full w-full object-cover object-center select-none"
          />

          {/* Speaking live acoustic equalizer pill overlay at bottom edge of large frame */}
          {size === 'lg' && isSpeaking && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center"
            >
              <div className="flex items-end gap-1 rounded-full bg-slate-900/75 px-3 py-1.5 backdrop-blur-xs ring-1 ring-sky-400/50">
                {barMultipliers.map((mult, idx) => {
                  const barH = Math.max(4, Math.min(18, 4 + openAmt * 14 * mult));
                  return (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-sky-400 transition-[height] duration-100"
                      style={{ height: `${barH.toFixed(1)}px` }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
