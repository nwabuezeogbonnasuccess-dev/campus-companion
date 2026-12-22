"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { answers, helpTopics } from "@/content/answers";
import { rank } from "@/lib/search";

type Topic = (typeof helpTopics)[number];

export function HelpSearch() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const typed = query.trim();
  const found = rank(answers, query, (a) => [
    [a.question, 4],
    [a.topic, 2],
    [a.answer, 1],
  ]);
  const shown = typed ? helpTopics : topic ? [topic] : helpTopics;

  return (
    <>
      <label className="flex min-h-14 items-center gap-3 rounded-full bg-surface px-5 ring-1 ring-line focus-within:ring-2 focus-within:ring-sunrise">
        <Search aria-hidden size={20} className="shrink-0 text-sunrise-ink" />
        <span className="sr-only">Search answers</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask anything, like hostel or fees"
          className="min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted focus:outline-none"
        />
      </label>

      {typed ? null : (
        <div role="group" aria-label="Topics" className="-mx-5 mt-4 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
            {[null, ...helpTopics].map((t) => (
              <button
                key={t ?? "all"}
                type="button"
                aria-pressed={topic === t}
                onClick={() => setTopic(t)}
                className={`press min-h-11 rounded-full px-4 font-semibold whitespace-nowrap transition-colors duration-200 ${
                  topic === t ? "bg-sunrise text-on-sunrise" : "border border-line"
                }`}
              >
                {t ?? "All"}
              </button>
            ))}
          </div>
        </div>
      )}

      {typed && !found.length ? (
        <p className="mt-8 text-lg text-muted">No answer for that yet. Ask us below and we&apos;ll find out.</p>
      ) : null}

      {shown.map((t) => {
        const list = found.filter((a) => a.topic === t);
        if (typed && !list.length) return null;
        return (
          <section key={t} className="mt-10">
            <h2 className="font-display text-2xl font-bold">{t}</h2>
            {list.length ? (
              <ul className="mt-3 space-y-2">
                {list.map((a) => (
                  <li key={a.question}>
                    <details className="group rounded-2xl bg-surface open:ring-1 open:ring-sunrise/50">
                      <summary className="press flex min-h-14 cursor-pointer list-none items-center gap-4 px-4 py-3 text-lg leading-snug font-semibold [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">{a.question}</span>
                        <Plus
                          aria-hidden
                          size={20}
                          className="shrink-0 text-sunrise-ink transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
                        />
                      </summary>
                      <div className="unfold px-4 pb-4">
                        <p className="max-w-[60ch] text-lg leading-relaxed text-muted">{a.answer}</p>
                        {a.link ? (
                          <Link
                            href={a.link.href}
                            className="mt-2 inline-flex min-h-11 items-center font-semibold text-sunrise-ink underline underline-offset-4"
                          >
                            {a.link.label}
                          </Link>
                        ) : null}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted">We&apos;re confirming these answers with students and offices.</p>
            )}
          </section>
        );
      })}
    </>
  );
}
