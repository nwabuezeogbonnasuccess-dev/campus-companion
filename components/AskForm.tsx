"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button, fieldClass } from "@/components/map/bits";
import { brand } from "@/lib/brand";

// Opens the student's own email app with the message filled in. The app itself sends nothing.
export function AskForm({ title, subject, hint }: { title: string; subject: string; hint: string }) {
  const [text, setText] = useState("");
  const href = `mailto:${brand.contactEmail}?subject=${encodeURIComponent(`${brand.name}: ${subject}`)}&body=${encodeURIComponent(text)}`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = href;
      }}
      className="rounded-3xl bg-laterite/12 p-5 ring-1 ring-laterite/35 sm:p-6"
    >
      <label>
        <span className="font-display text-xl font-bold">{title}</span>
        <textarea
          required
          rows={3}
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={hint}
          className={`${fieldClass} !bg-page`}
        />
      </label>
      <Button look="main" type="submit" className="mt-3">
        <Send aria-hidden size={18} /> Write email
      </Button>
      <p className="mt-3 text-sm text-muted">Opens your email app, addressed to our team.</p>
    </form>
  );
}
