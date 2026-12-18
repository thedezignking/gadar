"use client";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  CheckCircleIcon,
  WarningCircleIcon,
  CameraIcon,
} from "@phosphor-icons/react";
import { admit } from "@/app/dashboard/attendee-actions";
import { parseQR, type Admission, type Attendee } from "@/lib/attendees/model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AttendeeList from "./attendee-list";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
type Attempt = { input: string; request: string; manual: boolean };
const labels: Record<Admission["status"], string> = {
  admitted: "Admitted",
  duplicate: "Already checked in",
  invalid: "Invalid ticket",
  wrong_event: "Ticket belongs to another event",
  closed: "Event closed for admission",
  inactive: "Booking is not active",
  uncertain: "Entry unconfirmed",
  denied: "Check-in access unavailable or revoked",
};
export default function Door({
  id,
  title,
  status,
  restricted = false,
}: {
  id: string;
  title: string;
  status: string;
  restricted?: boolean;
}) {
  const [result, setResult] = useState<Admission | null>(null),
    [attempt, setAttempt] = useState<Attempt | null>(null),
    [pending, setPending] = useState(false),
    [text, setText] = useState(""),
    [camera, setCamera] = useState(false),
    [error, setError] = useState(""),
    [chosen, setChosen] = useState<Attendee | null>(null),
    [refresh, setRefresh] = useState(0);
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    cameraRun = useRef(0),
    busy = useRef(false),
    alive = useRef(true);
  function stop() {
    cameraRun.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (timer.current) clearTimeout(timer.current);
    setCamera(false);
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // Invalidate any pending camera permission request, not a DOM ref.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      cameraRun.current++;
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  async function submit(a: Attempt) {
    if (busy.current) return;
    busy.current = true;
    stop();
    setAttempt(a);
    setPending(true);
    setError("");
    let r: Admission;
    try {
      r = await Promise.race([
        admit(id, a.input, a.request, a.manual),
        new Promise<Admission>((resolve) =>
          setTimeout(() => resolve({ status: "uncertain" }), 15000),
        ),
      ]);
    } catch {
      r = { status: "uncertain" };
    }
    if (alive.current) {
      setResult(r);
      setPending(false);
      if (r.status !== "uncertain") setAttempt(null);
      setRefresh((n) => n + 1);
    }
    busy.current = false;
  }
  async function startCamera() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera is unavailable. Use manual lookup or paste the QR contents.",
      );
      return;
    }
    const generation = ++cameraRun.current;
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (!alive.current || generation !== cameraRun.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      setCamera(true);
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      const canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d", { willReadFrequently: true });
      const scan = () => {
        if (!alive.current || generation !== cameraRun.current) return;
        const v = video.current;
        if (v && v.readyState >= 2 && ctx) {
          const scale = Math.min(1, 720 / v.videoWidth);
          canvas.width = v.videoWidth * scale;
          canvas.height = v.videoHeight * scale;
          if (canvas.width && canvas.height) {
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const qr = jsQR(image.data, image.width, image.height, {
              inversionAttempts: "dontInvert",
            });
            if (qr) {
              stop();
              if (parseQR(qr.data))
                void submit({
                  input: qr.data,
                  request: crypto.randomUUID(),
                  manual: false,
                });
              else setResult({ status: "invalid" });
              return;
            }
          }
        }
        timer.current = setTimeout(scan, 300);
      };
      scan();
    } catch {
      stop();
      setError(
        "Camera permission was denied or the camera is unavailable. Manual lookup is ready below.",
      );
    }
  }
  return (
    <div className="management space-y-6">
      <h1 className="text-page">Check-in · {title}</h1>
      <p>
        Online confirmation is required. Each QR admits one place. Check the
        result before allowing entry.
      </p>
      {status !== "published" && (
        <p role="status">This event is {status}. Admission is stopped.</p>
      )}
      <section className="manage-panel space-y-4">
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          hidden={!camera}
          className="w-full rounded-control"
          aria-label="QR camera preview"
        />
        {camera ? (
          <Button variant="secondary" onClick={stop}>
            Stop camera
          </Button>
        ) : (
          <Button
            disabled={status !== "published" || pending || !!attempt}
            onClick={startCamera}
          >
            <CameraIcon />
            Scan QR with camera
          </Button>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit({
              input: text,
              request: crypto.randomUUID(),
              manual: false,
            });
          }}
        >
          <Input
            aria-label="QR contents"
            placeholder="Paste QR contents"
            value={text}
            maxLength={160}
            onChange={(e) => setText(e.target.value)}
            disabled={pending || !!attempt}
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={pending || !!attempt || status !== "published"}
          >
            Check QR
          </Button>
        </form>
        {pending && <p role="status">Confirming entry…</p>}
        {error && <p role="alert">{error}</p>}
        {result && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-control border p-4 space-y-2"
          >
            {result.status === "admitted" ? (
              <CheckCircleIcon size={36} className="text-success" />
            ) : (
              <WarningCircleIcon size={36} className="text-caution" />
            )}
            <h2 className="text-section">{labels[result.status]}</h2>
            {result.name && <p>{result.name}</p>}
            {result.checkedInAt && (
              <p>
                {new Date(result.checkedInAt).toLocaleString("en-GB", {
                  timeZone: "Africa/Lagos",
                  dateStyle: "medium",
                  timeStyle: "medium",
                })}{" "}
                WAT
              </p>
            )}
            {result.status === "uncertain" && (
              <>
                <p>Do not admit yet. Recheck this request when connected.</p>
                <Button
                  disabled={pending}
                  onClick={() => attempt && void submit(attempt)}
                >
                  Check again
                </Button>
              </>
            )}
          </div>
        )}
      </section>
      <AttendeeList
        id={id}
        door
        restricted={restricted}
        refresh={refresh}
        onAdmit={(r) => {
          if (pending || attempt) return;
          stop();
          setChosen(r);
        }}
      />
      <Dialog
        open={!!chosen}
        onOpenChange={(v) => {
          if (!pending && !v) setChosen(null);
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle>Confirm manual admission</DialogTitle>
          <DialogDescription>
            Check the guest’s booking details before admitting one place.
          </DialogDescription>
          <p>
            {chosen?.name} · {chosen?.ticket} · Place {chosen?.ordinal} of{" "}
            {chosen?.places}
          </p>
          <Button
            disabled={pending || !!attempt}
            onClick={() => {
              if (chosen) {
                const r = chosen;
                setChosen(null);
                void submit({
                  input: r.id,
                  request: crypto.randomUUID(),
                  manual: true,
                });
              }
            }}
          >
            Confirm one admission
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
