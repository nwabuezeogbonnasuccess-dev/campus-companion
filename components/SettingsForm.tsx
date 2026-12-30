"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Download, Play, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { welcomeSeen } from "@/components/Welcome";
import { Button } from "@/components/map/bits";
import { install, useInstall } from "@/lib/install";
import { hasOfflineMap, saveOfflineMap } from "@/lib/offline-map";
import { settings, type Settings } from "@/lib/settings";
import { eraseEverything } from "@/lib/store";
import { applyTextSize } from "@/lib/theme";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <div className="mt-3 divide-y divide-line border-y border-line">{children}</div>
    </section>
  );
}

// One choice out of a few, shown side by side.
function Choice<K extends "view" | "pace" | "text">({
  name,
  label,
  options,
  onChange,
}: {
  name: K;
  label: string;
  options: [value: Settings[K], label: string][];
  onChange?: (value: Settings[K]) => void;
}) {
  const current = settings.use()[name];
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
      <legend className="float-left font-semibold">{label}</legend>
      <div className="flex rounded-full bg-surface p-1 ring-1 ring-line">
        {options.map(([value, text]) => (
          <label
            key={value}
            className={`flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold transition-colors duration-200 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-sunrise ${
              current === value ? "bg-sunrise text-on-sunrise" : "text-muted"
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={current === value}
              onChange={() => {
                settings.set((s) => ({ ...s, [name]: value }));
                onChange?.(value);
              }}
              className="sr-only"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Switch({ name, label, detail }: { name: "voice" | "awake"; label: string; detail: string }) {
  const on = settings.use()[name];
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 py-3">
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={() => settings.set((s) => ({ ...s, [name]: !s[name] }))}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ring-1 ring-line transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-sunrise ${on ? "bg-sunrise" : "bg-surface"}`}
      >
        <span
          className={`size-6 rounded-full transition-transform duration-200 ease-out motion-reduce:transition-none ${on ? "translate-x-6 bg-on-sunrise" : "bg-muted"}`}
        />
      </span>
    </label>
  );
}

function Line({ label, detail, children }: { label: string; detail: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5">
      <div className="min-w-48 flex-1">
        <p className="font-semibold">{label}</p>
        <p role="status" className="text-sm text-muted">
          {detail}
        </p>
      </div>
      {children}
    </div>
  );
}

function OfflineMap() {
  const [state, setState] = useState<"checking" | "missing" | "saving" | "saved" | "failed">("checking");
  useEffect(() => {
    let gone = false;
    hasOfflineMap().then((yes) => !gone && setState(yes ? "saved" : "missing"));
    return () => {
      gone = true;
    };
  }, []);

  const words = {
    checking: "Checking…",
    missing: "Not saved yet. It saves by itself when you open the map with internet.",
    saving: "Saving…",
    saved: "Saved on this phone",
    failed: "That didn't work. Check your internet and try again.",
  };
  return (
    <Line label="Campus map" detail={words[state]}>
      <Button
        disabled={state === "saving" || state === "checking"}
        onClick={() => {
          setState("saving");
          saveOfflineMap(true).then(
            () => setState("saved"),
            () => setState("failed"),
          );
        }}
      >
        <Download aria-hidden size={18} /> {state === "saved" ? "Update" : "Save"}
      </Button>
    </Line>
  );
}

// Shows the welcome (Enyioma and five things worth knowing) again, on the Home screen.
function WelcomeAgain() {
  const router = useRouter();
  return (
    <Line label="Welcome" detail="The short list you saw the first time">
      <Button
        onClick={() => {
          welcomeSeen.set(false);
          router.push("/");
        }}
      >
        <Play aria-hidden size={18} /> Show it again
      </Button>
    </Line>
  );
}

function Version() {
  const [detail, setDetail] = useState("New versions arrive by themselves");
  async function check() {
    setDetail("Checking…");
    try {
      const worker = await navigator.serviceWorker?.getRegistration();
      if (!worker) return setDetail("Updates aren't available in this browser");
      await worker.update();
      setDetail(worker.installing || worker.waiting ? "Getting the new version…" : "You have the newest version");
    } catch {
      setDetail("Couldn't check. You may be offline.");
    }
  }
  return (
    <Line label="Updates" detail={detail}>
      <Button onClick={check}>
        <RefreshCw aria-hidden size={18} /> Check now
      </Button>
    </Line>
  );
}

function Install() {
  const state = useInstall();
  const words = {
    installed: "Installed on this phone",
    ready: "Opens full-screen from your home screen",
    "by-hand": "In your browser's menu, choose Install app or Add to Home Screen",
  };
  return (
    <Line label="Home screen app" detail={words[state]}>
      {state === "ready" ? <Button onClick={() => void install()}>Install</Button> : null}
    </Line>
  );
}

function Erase() {
  const [step, setStep] = useState<"idle" | "sure" | "done">("idle");
  return (
    <Line
      label="Delete my data"
      detail={
        step === "done"
          ? "Deleted"
          : step === "sure"
            ? "Your places, timetable, grades and checklist will be gone for good."
            : "Everything you've added is stored only on this phone"
      }
    >
      <div className="flex gap-2">
        {step === "sure" ? <Button onClick={() => setStep("idle")}>Keep</Button> : null}
        <Button
          onClick={() => {
            if (step !== "sure") return setStep("sure");
            eraseEverything();
            applyTextSize("normal");
            setStep("done");
          }}
        >
          <Trash2 aria-hidden size={18} /> {step === "sure" ? "Yes, delete" : "Delete"}
        </Button>
      </div>
    </Line>
  );
}

export function SettingsForm() {
  return (
    <>
      <Section title="Reading">
        <Choice
          name="text"
          label="Text size"
          options={[
            ["normal", "Normal"],
            ["large", "Large"],
            ["larger", "Larger"],
          ]}
          onChange={applyTextSize}
        />
      </Section>
      <Section title="Map and directions">
        <Choice
          name="view"
          label="Open the map in"
          options={[
            ["3d", "3D"],
            ["2d", "Flat"],
          ]}
        />
        <Choice
          name="pace"
          label="Walking speed"
          options={[
            ["easy", "Easy"],
            ["normal", "Normal"],
            ["fast", "Fast"],
          ]}
        />
        <Switch name="voice" label="Voice directions" detail="Says each turn out loud" />
        <Switch name="awake" label="Keep the screen on" detail="Only while you're following a route" />
      </Section>
      <Section title="Without internet">
        <OfflineMap />
      </Section>
      <Section title="App">
        <Install />
        <WelcomeAgain />
        <Version />
      </Section>
      <Section title="Privacy">
        <Line
          label="Your location"
          detail="Used only on this phone, to show the blue dot and guide you. Never saved, never sent to us."
        />
        <Erase />
      </Section>
    </>
  );
}
