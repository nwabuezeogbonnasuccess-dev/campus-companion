"use client";

// The home screen: the real 3D campus with one question over it, "Where to?", then the few
// things a student needs today. Everything here comes from data the app already has:
// places, the walking view and the help desk answers.
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Footprints, MapPin, Navigation, Search, Settings } from "lucide-react";
import { answers } from "@/content/answers";
import { notices } from "@/content/updates";
import { brand } from "@/lib/brand";
import { Welcome } from "@/components/Welcome";
import { usePlaces, type Place } from "@/lib/places";
import { searchPlaces } from "@/lib/search";
import { useBrowserValue } from "@/lib/store";

// Places students look for most in their first weeks, in the order a fresher meets them.
const POPULAR: { id: string; label: string }[] = [
  { id: "library", label: "Library" },
  { id: "gst-complex", label: "GST Complex" },
  { id: "hall-b", label: "Hall B" },
  { id: "admin-block", label: "Admin Block" },
  { id: "cafeteria", label: "Cafeteria" },
  { id: "medical-centre", label: "Medical Centre" },
  { id: "access-bank", label: "Access Bank" },
];

const mapFind = (what: string) => `/map#find=${encodeURIComponent(what)}`;

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const hour = useBrowserValue(() => new Date().getHours(), 9);
  const places = usePlaces();

  // Links shared before the app had a home screen pointed at /#place=..., which is now here.
  useEffect(() => {
    if (/^#(place|at|find|walk|to=)/.test(window.location.hash)) router.replace(`/map${window.location.hash}`);
  }, [router]);

  const questions = answers.filter((a) => a.topic !== "Using the app").slice(0, 3);
  const shown = questions.length >= 2 ? questions : answers.slice(0, 3);
  const latest = notices[0];

  return (
    <div className="pb-32 lg:pb-16">
      <Welcome />
      {/* The campus, with the question over it */}
      <section className="relative isolate overflow-hidden" aria-labelledby="where-to">
        <div className="home-campus absolute inset-0 -z-10">
          <Image
            src="/images/campus-home.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="home-drift object-cover object-[50%_40%]"
          />
          {/* fades the picture into the page, so the words below it stay easy to read */}
          <div className="absolute inset-0 bg-gradient-to-b from-page/70 via-page/5 to-page" />
        </div>

        <div className="mx-auto flex min-h-[min(68svh,600px)] max-w-3xl flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-semibold">{greeting(hour)}</p>
            <Link
              href="/settings"
              aria-label="Settings"
              className="grid size-11 place-items-center rounded-full bg-page/70 text-ink backdrop-blur"
            >
              <Settings aria-hidden size={20} />
            </Link>
          </div>

          <div className="mt-auto pb-6">
            <h1 id="where-to" className="home-title font-display text-[clamp(3.5rem,17vw,6.5rem)] leading-[0.85] font-extrabold tracking-[-0.03em]">
              Where to?
            </h1>
            <form
              role="search"
              className="mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(mapFind(query.trim()));
              }}
            >
              <label htmlFor="home-search" className="sr-only">
                Search for a building, office or service
              </label>
              <div className="flex min-h-14 items-center gap-3 rounded-full bg-surface px-5 shadow-2xl ring-1 ring-line focus-within:ring-2 focus-within:ring-sunrise">
                <Search aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
                <input
                  id="home-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="A building, office or service"
                  className="min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted focus:outline-none"
                  enterKeyHint="search"
                />
              </div>
            </form>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        {/* Places freshers look for first */}
        <nav aria-label="Popular places" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
            {POPULAR.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/map#place=${p.id}`}
                  className="flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-semibold whitespace-nowrap"
                >
                  <MapPin aria-hidden size={16} className="text-laterite" strokeWidth={2.5} />
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Seeing campus before arriving */}
        <Link
          href="/map#walk"
          className="mt-8 flex items-center gap-4 rounded-3xl bg-laterite/15 p-5 ring-1 ring-laterite/40"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-laterite text-white">
            <Footprints aria-hidden size={22} />
          </span>
          <span className="flex-1">
            <span className="block font-display text-xl font-bold">Walk around campus</span>
            <span className="block text-muted">See ESUT at eye level, from anywhere, before you arrive.</span>
          </span>
          <ChevronRight aria-hidden size={20} className="text-muted" />
        </Link>

        {/* Got a class? Say where, and get the way there */}
        <ClassFinder places={places} />

        {/* A few real questions from the help desk */}
        <section aria-labelledby="asked" className="mt-12">
          <h2 id="asked" className="font-display text-2xl font-bold">
            Questions freshers ask
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {shown.map((a) => (
              <li key={a.question}>
                <Link href="/help" className="flex min-h-14 items-center justify-between gap-4 py-3 text-lg font-semibold">
                  {a.question}
                  <ChevronRight aria-hidden size={20} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/help" className="mt-4 inline-block font-semibold text-sunrise-ink underline underline-offset-4">
            All answers in the help desk
          </Link>
        </section>

        {latest ? (
          <section aria-labelledby="latest" className="mt-12">
            <h2 id="latest" className="font-display text-2xl font-bold">
              On campus
            </h2>
            <Link href="/updates" className="mt-3 block rounded-2xl bg-surface p-5">
              <span className="block text-sm text-muted">{latest.date}</span>
              <span className="mt-1 block text-lg font-semibold">{latest.title}</span>
            </Link>
          </section>
        ) : null}

        <p className="mt-16 text-sm text-muted">
          {brand.name} is an independent student project, not an official ESUT app.
        </p>
      </div>
    </div>
  );
}

// "Got a class? Where?" The student types the hall, picks it from the matches, and the map
// opens with the walking way there from where they stand.
function ClassFinder({ places }: { places: Place[] }) {
  const router = useRouter();
  const [where, setWhere] = useState("");
  const matches = where.trim().length >= 2 ? searchPlaces(places, where).slice(0, 4) : [];
  const go = (p: Place) => router.push(`/map#to=${encodeURIComponent(p.id)}`);

  return (
    <section aria-labelledby="got-class" className="mt-12 rounded-3xl bg-surface p-5 sm:p-6">
      <h2 id="got-class" className="font-display text-3xl font-bold">
        Got a class?
      </h2>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (matches[0]) go(matches[0]);
          else if (where.trim()) router.push(mapFind(where.trim()));
        }}
      >
        <label htmlFor="class-where" className="text-lg text-muted">
          Where is it?
        </label>
        <div className="mt-2 flex min-h-14 items-center gap-3 rounded-2xl bg-page px-4 ring-1 ring-line focus-within:ring-2 focus-within:ring-sunrise">
          <MapPin aria-hidden size={20} className="shrink-0 text-laterite" />
          <input
            id="class-where"
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            placeholder="Hall B, GST Complex, Lab 2..."
            className="min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted focus:outline-none"
            enterKeyHint="go"
            autoComplete="off"
          />
        </div>
      </form>
      {matches.length ? (
        <ul className="mt-3 divide-y divide-line" aria-label="Matching places">
          {matches.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => go(p)}
                className="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left text-lg font-semibold"
              >
                {p.name}
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sunrise px-4 py-2 text-base text-on-sunrise">
                  <Navigation aria-hidden size={16} /> Directions
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : where.trim().length >= 2 ? (
        <p className="mt-3 text-muted">No place by that name yet. Press enter to search the map.</p>
      ) : null}
    </section>
  );
}
