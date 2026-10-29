"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, CameraOff, CheckCircle2, Keyboard, XCircle } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/ui/overlays";
import { checkInMember } from "@/app/actions/events";
import { cn } from "@/lib/utils";

/**
 * Uses the browser's built-in BarcodeDetector where available (Chrome, Edge,
 * Android). Everywhere else — Safari and Firefox — the manual code box below
 * does the same job, so the door always has a working check-in.
 */

type Feedback = { ok: boolean; message: string; name?: string } | null;

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => {
      detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
    };
  }
}

export function QrScanner({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const lastScan = React.useRef<{ code: string; at: number }>({ code: "", at: 0 });

  const [scanning, setScanning] = React.useState(false);
  const [supported, setSupported] = React.useState(true);
  const [feedback, setFeedback] = React.useState<Feedback>(null);
  const [manual, setManual] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setSupported(typeof window !== "undefined" && "BarcodeDetector" in window);
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      void loop();
    } catch {
      toast("Couldn't open the camera. Use the code box instead.", "error");
    }
  }

  async function loop() {
    if (!window.BarcodeDetector) return;
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });

    const tick = async () => {
      if (!streamRef.current || !videoRef.current) return;
      try {
        const codes = await detector.detect(videoRef.current);
        const code = codes[0]?.rawValue;
        if (code) {
          const now = Date.now();
          // Ignore the same code repeating while it sits in frame.
          if (!(lastScan.current.code === code && now - lastScan.current.at < 3000)) {
            lastScan.current = { code, at: now };
            submit(code);
          }
        }
      } catch {
        /* a dropped frame is not worth reporting */
      }
      if (streamRef.current) requestAnimationFrame(() => void tick());
    };

    void tick();
  }

  function submit(code: string) {
    startTransition(async () => {
      const res = await checkInMember(eventId, code);
      if (res.ok) {
        setFeedback({ ok: true, message: "Checked in", name: res.member?.name });
        router.refresh();
      } else {
        setFeedback({ ok: false, message: res.error });
      }
      setTimeout(() => setFeedback(null), 2600);
    });
  }

  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-4/3 bg-ax-ink">
        <video
          ref={videoRef}
          playsInline
          muted
          className={cn("size-full object-cover", !scanning && "opacity-0")}
        />

        {!scanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center text-white">
            <Camera className="size-10 opacity-60" />
            <div>
              <p className="font-display font-bold">Scanner idle</p>
              <p className="mt-1 max-w-64 text-sm text-white/60">
                {supported
                  ? "Point the camera at a member's QR code."
                  : "This browser can't scan QR codes. Use the code box below — Chrome or Edge support scanning."}
              </p>
            </div>
            {supported && (
              <Button variant="spark" icon={<Camera className="size-4" />} onClick={startCamera}>
                Start camera
              </Button>
            )}
          </div>
        )}

        {scanning && (
          <>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative size-56 rounded-3xl border-2 border-ax-yellow/70">
                <motion.span
                  className="absolute inset-x-0 h-0.5 rounded-full bg-ax-yellow shadow-[0_0_12px_#FED501]"
                  animate={{ top: ["4%", "96%", "4%"] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                />
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 border-white/30 bg-ax-ink/60 text-white backdrop-blur hover:bg-ax-ink/80"
              icon={<CameraOff className="size-3.5" />}
              onClick={stopCamera}
            >
              Stop
            </Button>
          </>
        )}

        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-white",
                feedback.ok ? "bg-emerald-600/92" : "bg-rose-600/92",
              )}
            >
              {feedback.ok ? (
                <CheckCircle2 className="size-14" />
              ) : (
                <XCircle className="size-14" />
              )}
              <div>
                <p className="font-display text-2xl font-extrabold">
                  {feedback.name ?? feedback.message}
                </p>
                {feedback.name && <p className="mt-1 text-white/80">{feedback.message}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-[var(--border)] p-4">
        <Field
          label="Or type a member code"
          hint="Their QR value or username. Works on any browser."
          className="mb-0"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manual.trim()) return;
              submit(manual.trim());
              setManual("");
            }}
            className="flex gap-2"
          >
            <Input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="AX-XXXXXXXX"
              autoCapitalize="characters"
            />
            <Button
              type="submit"
              loading={pending}
              disabled={!manual.trim()}
              icon={<Keyboard className="size-4" />}
            >
              Check in
            </Button>
          </form>
        </Field>
      </div>
    </Card>
  );
}
