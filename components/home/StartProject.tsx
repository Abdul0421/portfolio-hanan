"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { ProfileData } from "@/lib/types";
import s from "./Contact.module.css";

const needs = [
  "an AI or computer vision prototype",
  "a web app or interactive dashboard",
  "an HSE (K3) or OEE system study",
  "a UI/UX or 3D visual project",
  "an Industrial Engineering collaborator",
] as const;

const times = ["as soon as possible", "within a month", "within three months", "with flexible timing"] as const;

export function StartProject({ profile }: { profile: ProfileData }) {
  const [name, setName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [need, setNeed] = useState<string>(needs[0]);
  const [time, setTime] = useState<string>(times[1]);
  const [more, setMore] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const who = name.trim();
  const text = [`Hi Hanan,${who ? ` I'm ${who}.` : ""} I need ${need} ${time}.`, more.trim()].filter(Boolean).join("\n\n");
  const subject = need === needs[4] ? "Collaboration inquiry" : "Project inquiry";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!who) {
      setStatus("error");
      setFeedback("Please fill in your name first.");
      return;
    }
    setStatus("sending");
    setFeedback("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: who,
          email: senderEmail.trim(),
          need,
          timeline: time,
          message: more.trim() || text,
        }),
      });
      if (!res.ok) throw new Error("Could not deliver message.");
      setStatus("sent");
      setFeedback("Message saved directly to Hanan’s inbox. Expect a reply soon.");
      setMore("");
    } catch {
      setStatus("error");
      setFeedback("Could not send right now. You can use WhatsApp or email directly.");
    }
  };

  return (
    <form className={s.form} onSubmit={handleSubmit}>
      <p className={s.sentence}>
        Hi Hanan, I’m{" "}
        <input
          aria-label="Your name"
          autoComplete="name"
          placeholder="your name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ width: `${Math.max(9, name.length + 1)}ch` }}
        />
        . I need{" "}
        <select aria-label="What you need" value={need} onChange={(e) => setNeed(e.target.value)}>
          {needs.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>{" "}
        <select aria-label="When you need it" value={time} onChange={(e) => setTime(e.target.value)}>
          {times.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        .
      </p>
      <label className={s.more}>
        <span>Your email (optional, for direct reply)</span>
        <input
          type="email"
          placeholder="name@company.com"
          value={senderEmail}
          onChange={(e) => setSenderEmail(e.target.value)}
          style={{
            display: "block",
            width: "100%",
            minHeight: 48,
            padding: "10px 16px",
            border: "1px solid var(--line)",
            borderRadius: 12,
            background: "color-mix(in srgb, var(--panel) 70%, transparent)",
            color: "var(--fg)",
            font: "inherit",
          }}
        />
      </label>
      <label className={s.more}>
        <span>Anything else I should know (optional)</span>
        <textarea rows={3} maxLength={900} value={more} onChange={(e) => setMore(e.target.value)} />
      </label>
      <div className="row">
        <button type="submit" className="btn" disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : "Send message"}
        </button>
        <a className="btn line" href={`${profile.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          <Icon name="whatsapp" className={s.btnIcon} />
          WhatsApp
        </a>
        <a className="btn line" href={`mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}>
          Email
        </a>
      </div>
      {feedback && (
        <p className={s.note} role="status" style={{ color: status === "error" ? "#ff9ca8" : "var(--accent)" }}>
          {feedback}
        </p>
      )}
      {!feedback && (
        <p className={`quiet ${s.note}`}>
          Send directly to my dashboard inbox, or open your draft in WhatsApp or email.
        </p>
      )}
    </form>
  );
}
