import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, SwitchCamera, X, AlertTriangle, Check } from 'lucide-react';

interface FaceCameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string, fileName: string) => void;
}

export const FaceCameraCaptureModal: React.FC<FaceCameraCaptureModalProps> = ({
  open,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraState, setCameraState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [capturedPreview, setCapturedPreview] = useState<string>('');

  const stopStream = useCallback(() => {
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
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCapturedPreview('');
      setCameraState('loading');
      setErrorMsg('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setErrorMsg(
          'مرورگر یا دستگاه شما از دسترسی مستقیم به دوربین پشتیبانی نمی‌کند. لطفاً از مرورگر به‌روز دارای دوربین استفاده کنید.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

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
            'دسترسی به دوربین مسدود شده است. لطفاً از تنظیمات مرورگر اجازه استفاده از دوربین را صادر کرده و دوباره تلاش کنید.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setErrorMsg(
            'هیچ دوربینی روی این دستگاه شناسایی نشد. برای احراز هویت چهره، اتصال دوربین فعال الزامی است.'
          );
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setErrorMsg(
            'دوربین در حال استفاده توسط برنامه دیگری است. برنامه دیگر را ببندید و دوباره تلاش کنید.'
          );
        } else {
          setErrorMsg(
            'راه‌اندازی دوربین امکان‌پذیر نشد. لطفاً دسترسی دوربین را بررسی و دوباره تلاش کنید.'
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedPreview('');
      return;
    }
    startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [open, facingMode, startCamera, stopStream]);

  const handleTakeSnapshot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const maxEdge = 480;
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    setCapturedPreview(dataUrl);
    stopStream();
  };

  const handleConfirmSnapshot = () => {
    if (!capturedPreview) return;
    const stamp = new Date().toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    onCapture(capturedPreview, `تصویر زنده دوربین (${stamp})`);
    setCapturedPreview('');
    onClose();
  };

  const handleRetake = () => {
    setCapturedPreview('');
    startCamera(facingMode);
  };

  const handleToggleFacing = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  if (!open) return null;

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
        aria-label="ثبت تصویر زنده چهره با دوربین"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                ثبت تصویر زنده چهره فرد
              </h3>
              <p className="text-[11px] text-slate-500">
                فقط از طریق دوربین زنده برای احراز هویت دقیق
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

        <div className="space-y-3.5 p-4">
          {/* Viewfinder or Captured Preview */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
            {capturedPreview ? (
              <img
                src={capturedPreview}
                alt="پیش‌نمایش عکس ثبت‌شده چهره"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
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

                {cameraState === 'ready' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-36 rounded-full border-2 border-dashed border-amber-300/85 shadow-[0_0_0_9999px_rgba(15,23,42,0.28)]" />
                  </div>
                )}

                {cameraState === 'loading' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/85 text-xs font-bold text-white">
                    <Camera className="h-6 w-6 animate-pulse text-amber-400" />
                    <span>در حال اتصال به دوربین...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/95 p-5 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200">{errorMsg}</p>
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white transition hover:bg-amber-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>تلاش مجدد دوربین</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-slate-600">
            {capturedPreview
              ? 'در صورت واضح بودن چهره، دکمه تایید و ثبت تصویر را بزنید.'
              : 'چهره فرد را بدون عینک دودی یا ماسک داخل کادر بیضی قرار دهید و عکس را ثبت کنید.'}
          </p>

          {/* Action Controls */}
          {capturedPreview ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRetake}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>گرفتن عکس مجدد</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmSnapshot}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" />
                <span>تایید و ثبت تصویر</span>
              </button>
            </div>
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
                onClick={handleTakeSnapshot}
                disabled={cameraState !== 'ready'}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 text-xs font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Camera className="h-4 w-4" />
                <span>ثبت عکس چهره</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
