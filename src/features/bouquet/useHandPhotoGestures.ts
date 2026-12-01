import { useEffect, useRef, useState } from 'react';

export interface HandGestureState {
  isActive: boolean;
  isLoading: boolean;
  error: string | null;
  handDetected: boolean;
  isPinching: boolean;
  /** Normalized horizontal hand position [0..1], mirrored like a selfie camera */
  handX: number;
  /** Continuous horizontal velocity from hand movement for sweeping the photo orbit */
  handVelocityX: number;
  /** Discrete swipe trigger when a fast horizontal swipe is detected */
  swipeSeq: { dir: 'next' | 'prev'; id: number } | null;
}

declare global {
  interface Window {
    Hands?: new (config: { locateFile: (file: string) => string }) => {
      setOptions: (opts: Record<string, unknown>) => void;
      onResults: (cb: (results: { multiHandLandmarks?: Array<Array<{ x: number; y: number; z: number }>> }) => void) => void;
      send: (input: { image: HTMLVideoElement }) => Promise<void>;
      close?: () => Promise<void>;
    };
  }
}

let mediapipeLoadPromise: Promise<void> | null = null;

function loadMediaPipeHandsScript(): Promise<void> {
  if (typeof window !== 'undefined' && window.Hands) {
    return Promise.resolve();
  }
  if (mediapipeLoadPromise) return mediapipeLoadPromise;

  mediapipeLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js';
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      mediapipeLoadPromise = null;
      reject(new Error('Không thể tải thư viện nhận diện bàn tay.'));
    };
    document.head.appendChild(script);
  });

  return mediapipeLoadPromise;
}

export function useHandPhotoGestures(
  enabled: boolean,
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>
) {
  const [state, setState] = useState<HandGestureState>({
    isActive: false,
    isLoading: false,
    error: null,
    handDetected: false,
    isPinching: false,
    handX: 0.5,
    handVelocityX: 0,
    swipeSeq: null,
  });

  // Live ref for 60fps RAF orbit loop without React re-render overhead
  const liveGestureRef = useRef({
    handDetected: false,
    isPinching: false,
    handX: 0.5,
    handVelocityX: 0,
  });

  useEffect(() => {
    if (!enabled) {
      liveGestureRef.current = {
        handDetected: false,
        isPinching: false,
        handX: 0.5,
        handVelocityX: 0,
      };
      setState({
        isActive: false,
        isLoading: false,
        error: null,
        handDetected: false,
        isPinching: false,
        handX: 0.5,
        handVelocityX: 0,
        swipeSeq: null,
      });
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let videoEl: HTMLVideoElement | null = null;
    let rafId = 0;
    let lastSendTime = 0;
    let isSending = false;
    let prevSmoothedX = 0.5;
    let smoothedX = 0.5;
    let smoothedPinch = 0.12;
    let smoothedVelocity = 0;
    let currentPinching = false;
    let lastSwipeTime = 0;
    let swipeCounter = 0;
    let handsInstance: ReturnType<NonNullable<typeof window.Hands>['prototype']['constructor']> | null = null;

    const start = async () => {
      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Trình duyệt không hỗ trợ camera.');
        }

        await loadMediaPipeHandsScript();
        if (cancelled) return;

        if (!window.Hands) {
          throw new Error('Không khởi tạo được MediaPipe Hands.');
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        videoEl = document.createElement('video');
        videoEl.srcObject = stream;
        videoEl.playsInline = true;
        videoEl.muted = true;
        await videoEl.play();
        if (cancelled) return;

        const hands = new window.Hands({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });

        hands.onResults((results) => {
          if (cancelled) return;

          // Draw mirrored camera preview
          const canvas = previewCanvasRef.current;
          if (canvas && videoEl && videoEl.readyState >= 2) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.save();
              ctx.scale(-1, 1);
              ctx.drawImage(videoEl, -canvas.width, 0, canvas.width, canvas.height);
              ctx.restore();
            }
          }

          const lm = results.multiHandLandmarks?.[0];
          if (lm && lm.length >= 21) {
            // Mirror X so moving hand right increases rawX, then apply EMA smoothing
            const rawX = 1 - lm[9].x;
            smoothedX = smoothedX + (rawX - smoothedX) * 0.28;
            const deltaX = smoothedX - prevSmoothedX;
            prevSmoothedX = smoothedX;

            // Smooth pinch distance with hysteresis to prevent flicker around threshold
            const rawPinch = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
            smoothedPinch = smoothedPinch + (rawPinch - smoothedPinch) * 0.35;
            if (!currentPinching && smoothedPinch < 0.052) {
              currentPinching = true;
            } else if (currentPinching && smoothedPinch > 0.076) {
              currentPinching = false;
            }

            // Smooth continuous orbit velocity when hand is off-center or sweeping
            const centerOffset = smoothedX - 0.5;
            const deadzonedOffset =
              Math.abs(centerOffset) > 0.07
                ? Math.sign(centerOffset) * (Math.abs(centerOffset) - 0.07) * 2.4
                : 0;
            const targetVelocity = deadzonedOffset + deltaX * 10;
            smoothedVelocity = smoothedVelocity + (targetVelocity - smoothedVelocity) * 0.32;

            liveGestureRef.current = {
              handDetected: true,
              isPinching: currentPinching,
              handX: smoothedX,
              handVelocityX: smoothedVelocity,
            };

            // Detect brisk horizontal swipe to switch zoomed photo
            const now = performance.now();
            let nextSwipe: HandGestureState['swipeSeq'] = null;
            if (Math.abs(deltaX) > 0.055 && now - lastSwipeTime > 680) {
              lastSwipeTime = now;
              swipeCounter += 1;
              nextSwipe = { dir: deltaX > 0 ? 'next' : 'prev', id: swipeCounter };
            }

            // Only trigger React state updates when discrete UI states change
            setState((prev) => {
              if (
                prev.isActive &&
                !prev.isLoading &&
                prev.handDetected === true &&
                prev.isPinching === currentPinching &&
                !nextSwipe
              ) {
                return prev;
              }
              return {
                ...prev,
                isActive: true,
                isLoading: false,
                handDetected: true,
                isPinching: currentPinching,
                handX: smoothedX,
                handVelocityX: smoothedVelocity,
                swipeSeq: nextSwipe ?? prev.swipeSeq,
              };
            });
          } else {
            smoothedVelocity *= 0.8;
            currentPinching = false;
            liveGestureRef.current = {
              handDetected: false,
              isPinching: false,
              handX: 0.5,
              handVelocityX: 0,
            };
            setState((prev) => {
              if (prev.isActive && !prev.isLoading && !prev.handDetected && !prev.isPinching) {
                return prev;
              }
              return {
                ...prev,
                isActive: true,
                isLoading: false,
                handDetected: false,
                isPinching: false,
                handVelocityX: 0,
              };
            });
          }
        });

        handsInstance = hands;
        setState((s) => ({ ...s, isActive: true, isLoading: false }));

        const tick = async (now: number) => {
          if (cancelled) return;
          if (!isSending && videoEl && videoEl.readyState >= 2 && now - lastSendTime > 42) {
            lastSendTime = now;
            isSending = true;
            try {
              await hands.send({ image: videoEl });
            } catch {
              // Ignore transient frame errors
            } finally {
              isSending = false;
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Không thể bật camera điều khiển tay.';
          setState((s) => ({
            ...s,
            isActive: false,
            isLoading: false,
            error: msg,
          }));
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoEl) {
        videoEl.srcObject = null;
      }
      if (handsInstance && typeof handsInstance.close === 'function') {
        handsInstance.close().catch(() => {});
      }
    };
  }, [enabled, previewCanvasRef]);

  return { state, liveGestureRef };
}
