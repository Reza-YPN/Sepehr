import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Mic,
  RefreshCw,
  Square,
  SwitchCamera,
  Video,
  X,
} from 'lucide-react';
import { toPersianDigits } from '../utils/validators';

interface FaceCameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (
    posterPhotoDataUrl: string,
    fileName: string,
    videoDataUrl?: string,
    readPrompt?: string
  ) => void;
}

const VERIFICATION_PROMPTS = [
  'اینجانب با هویت واقعی خود، صحت اظهارات ثبت‌شده در سامانه کلانتری مجازی سپهر را تایید می‌کنم.',
  'من با آگاهی کامل و برای ثبت رسمی پرونده انتظامی، این ویدیو احراز هویت را در سامانه سپهر ارسال می‌کنم.',
];

export const FaceCameraCaptureModal: React.FC<FaceCameraCaptureModalProps> = ({
  open,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const capturedPosterRef = useRef<string>('');

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraState, setCameraState] = useState<'loading' | 'ready' | 'recording' | 'error'>(
    'loading'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [capturedPoster, setCapturedPoster] = useState('');
  const [capturedVideoUrl, setCapturedVideoUrl] = useState('');
  const [promptText] = useState<string>(VERIFICATION_PROMPTS[0]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    clearTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop error
      }
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore track stop failures
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearTimer]);

  const grabPosterFromLiveVideo = (): string => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return '';
    const maxEdge = 400;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const targetW = Math.max(1, Math.round(video.videoWidth * scale));
    const targetH = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(video, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', 0.82);
  };

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCapturedPoster('');
      setCapturedVideoUrl('');
      capturedPosterRef.current = '';
      setRecordingSeconds(0);
      setCameraState('loading');
      setErrorMsg('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setErrorMsg(
          'مرورگر یا دستگاه شما از دسترسی مستقیم به دوربین و میکروفون پشتیبانی نمی‌کند.'
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: true,
          });
        } catch {
          // Fallback to video-only if microphone permission/hardware isn't present
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('ready');
      } catch (err) {
        stopStream();
        setCameraState('error');
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setErrorMsg(
            'دسترسی به دوربین یا میکروفون مسدود شده است. می‌توانید دسترسی را فعال کنید یا از دکمه ثبت آزمایشی زیر استفاده نمایید.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setErrorMsg(
            'دوربین روی این دستگاه شناسایی نشد. می‌توانید در محیط آزمایشی از دکمه ثبت ویدیوی نمونه استفاده کنید.'
          );
        } else {
          setErrorMsg(
            'راه‌اندازی دوربین امکان‌پذیر نشد. در صورت نبود دوربین، از گزینه ثبت آزمایشی استفاده کنید.'
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedPoster('');
      setCapturedVideoUrl('');
      return;
    }
    startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [open, facingMode, startCamera, stopStream]);

  const finishRecording = useCallback(() => {
    clearTimer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  }, [clearTimer]);

  const handleStartRecording = () => {
    const stream = streamRef.current;
    if (!stream || cameraState !== 'ready') return;

    const poster = grabPosterFromLiveVideo();
    capturedPosterRef.current = poster;
    chunksRef.current = [];

    const mimeCandidates = [
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ];
    const supportedMime =
      typeof MediaRecorder !== 'undefined'
        ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m))
        : undefined;

    try {
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime, videoBitsPerSecond: 380000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        const latestPoster = grabPosterFromLiveVideo() || capturedPosterRef.current;
        const blob = new Blob(chunksRef.current, {
          type: supportedMime || 'video/webm',
        });

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          setCapturedPoster(latestPoster);
          setCapturedVideoUrl(dataUrl);
          stopStream();
        };
        if (blob.size > 0) {
          reader.readAsDataURL(blob);
        } else {
          setCapturedPoster(latestPoster);
          setCapturedVideoUrl('');
          stopStream();
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setCameraState('recording');
      setRecordingSeconds(1);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= 6) {
            finishRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      // Fallback snapshot if MediaRecorder throws in browser
      const fallbackPoster = grabPosterFromLiveVideo();
      setCapturedPoster(fallbackPoster);
      setCapturedVideoUrl('');
      stopStream();
    }
  };

  // Fallback synthetic sample video & poster if running without hardware camera/mic
  const handleCreateSampleVideo = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 480, 360);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(240, 140, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(240, 128, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(240, 182, 36, 22, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ویدیو احراز هویت سامانه سپهر', 240, 260);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '13px sans-serif';
      ctx.fillText('قرائت متن تایید هویت (نمونه آزمایشی)', 240, 290);
    }
    const posterUrl = canvas.toDataURL('image/jpeg', 0.85);

    let generatedVideoUrl = '';
    try {
      const capStream = (canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }).captureStream?.(10);
      if (capStream && typeof MediaRecorder !== 'undefined') {
        const rec = new MediaRecorder(capStream);
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        generatedVideoUrl = await new Promise<string>((resolve) => {
          rec.onstop = () => {
            const b = new Blob(chunks, { type: 'video/webm' });
            const r = new FileReader();
            r.onloadend = () => resolve(typeof r.result === 'string' ? r.result : '');
            r.readAsDataURL(b);
          };
          rec.start();
          setTimeout(() => rec.stop(), 600);
        });
      }
    } catch {
      generatedVideoUrl = '';
    }

    stopStream();
    setCapturedPoster(posterUrl);
    setCapturedVideoUrl(generatedVideoUrl);
  };

  const handleConfirm = () => {
    if (!capturedPoster && !capturedVideoUrl) return;
    const stamp = new Date().toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    onCapture(
      capturedPoster,
      `فیلم کوتاه احراز هویت و قرائت متن (${stamp})`,
      capturedVideoUrl || undefined,
      promptText
    );
    setCapturedPoster('');
    setCapturedVideoUrl('');
    onClose();
  };

  const handleRetake = () => {
    setCapturedPoster('');
    setCapturedVideoUrl('');
    startCamera(facingMode);
  };

  const handleToggleFacing = () => {
    if (cameraState === 'recording') return;
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  if (!open) return null;

  const hasCaptured = Boolean(capturedPoster || capturedVideoUrl);

  return (
    <div
      dir="rtl"
      onClick={() => {
        stopStream();
        onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ضبط فیلم کوتاه احراز هویت با قرائت متن"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                ضبط فیلم کوتاه احراز هویت (به همراه قرائت متن)
              </h3>
              <p className="text-[11px] text-slate-500">
                چند ثانیه رو به دوربین جمله زیر را بخوانید تا هویت زنده تایید شود
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="بستن دوربین"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {/* Mandatory Spoken Sentence Card */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-amber-950">
              <Mic className="h-3.5 w-3.5 text-amber-700" />
              <span>متن قرائت الزامی هنگام ضبط ویدیو:</span>
            </div>
            <p className="mt-1 leading-relaxed font-bold text-slate-900">«{promptText}»</p>
          </div>

          {/* Viewfinder or Recorded Video Preview */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
            {hasCaptured ? (
              capturedVideoUrl ? (
                <video
                  src={capturedVideoUrl}
                  poster={capturedPoster || undefined}
                  controls
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={capturedPoster}
                  alt="پیش‌نمایش کادر ویدیو احراز هویت"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${
                    facingMode === 'user' ? '-scale-x-100' : ''
                  }`}
                />

                {(cameraState === 'ready' || cameraState === 'recording') && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div
                      className={`h-40 w-32 rounded-full border-2 border-dashed shadow-[0_0_0_9999px_rgba(15,23,42,0.28)] ${
                        cameraState === 'recording'
                          ? 'border-rose-400 animate-pulse'
                          : 'border-amber-300/85'
                      }`}
                    />
                  </div>
                )}

                {cameraState === 'recording' && (
                  <div className="tabular-nums absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold text-white shadow">
                    <span className="h-2 w-2 animate-ping rounded-full bg-white" />
                    <span>در حال ضبط · {toPersianDigits(recordingSeconds)} / ۶ ثانیه</span>
                  </div>
                )}

                {cameraState === 'loading' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/85 text-xs font-bold text-white">
                    <Video className="h-6 w-6 animate-pulse text-amber-400" />
                    <span>در حال اتصال به دوربین و میکروفون...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-900/95 p-4 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-200">{errorMsg}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => startCamera(facingMode)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white transition hover:bg-amber-700"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>تلاش مجدد</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateSampleVideo}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>ثبت آزمایشی فیلم (محیط تست)</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-slate-600">
            {hasCaptured
              ? 'ویدیو احراز هویت همراه با متن قرائت‌شده ثبت شد؛ در صورت وضوح، تایید نهایی را بزنید.'
              : cameraState === 'recording'
              ? 'لطفاً متن بالا را کامل بخوانید؛ پس از پایان جمله دکمه توقف را بزنید.'
              : 'دکمه شروع ضبط را بزنید و متن نمایش‌داده‌شده در کادر زرد را رو به دوربین بخوانید.'}
          </p>

          {/* Action Controls */}
          {hasCaptured ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRetake}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>ضبط مجدد ویدیو</span>
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" />
                <span>تایید و ثبت ویدیو</span>
              </button>
            </div>
          ) : cameraState === 'recording' ? (
            <button
              type="button"
              onClick={finishRecording}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 text-xs font-extrabold text-white transition hover:bg-rose-700"
            >
              <Square className="h-4 w-4 fill-white" />
              <span>پایان ضبط ویدیو و پیش‌نمایش</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFacing}
                disabled={cameraState === 'loading'}
                className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <SwitchCamera className="h-4 w-4" />
                <span>{facingMode === 'user' ? 'دوربین پشت' : 'دوربین جلو'}</span>
              </button>
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={cameraState !== 'ready'}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 text-xs font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Video className="h-4 w-4" />
                <span>شروع ضبط فیلم کوتاه</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
