"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { fieldClass } from "@/components/map/bits";
import { answers, helpTopics } from "@/content/answers";
import { rank } from "@/lib/search";

export function HelpSearch() {
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const found = rank(answers, query, (a) => [
    [a.question, 4],
    [a.topic, 2],
    [a.answer, 1],
  ]);

  return (
    <>
      <label>
        <span className="sr-only">Search answers</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search answers"
          className={fieldClass}
        />
      </label>
      {typed && !found.length ? (
        <p className="mt-6 text-muted">No answer for that yet. Ask us below and we&apos;ll find out.</p>
      ) : null}

      {helpTopics.map((topic) => {
        const list = found.filter((a) => a.topic === topic);
        if (typed && !list.length) return null;
        return (
          <section key={topic} className="mt-8">
            <h2 className="font-display text-xl font-bold">{topic}</h2>
            {list.length ? (
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {list.map((a) => (
                  <li key={a.question}>
                    <details className="group">
                      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">{a.question}</span>
                        <ChevronDown aria-hidden size={20} className="shrink-0 text-muted group-open:rotate-180" />
                      </summary>
                      <p className="max-w-[60ch] pb-3 text-lg leading-relaxed text-muted">{a.answer}</p>
                      {a.link ? (
                        <Link
                          href={a.link.href}
                          className="mb-3 inline-flex min-h-11 items-center font-semibold text-sunrise-ink underline underline-offset-4"
                        >
                          {a.link.label}
                        </Link>
                      ) : null}
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-muted">We&apos;re confirming these answers with students and offices.</p>
            )}
          </section>
        );
      })}
    </>
  );
}
