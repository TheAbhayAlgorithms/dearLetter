"use client";

import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PaperShell } from "./components/paper-shell";
import { SlotsCard } from "./components/slots-card";
import { SealAnimation } from "./components/seal-animation";
import {
  HIGHLIGHT_COLORS,
  HighlightColor,
  isHighlightColor,
  parseHighlightSegments,
  stripHighlightMarkup,
} from "@/lib/highlights";

function addYears(date: Date, years: number) {
  const copy = new Date(date);
  copy.setFullYear(copy.getFullYear() + years);
  return copy;
}

function dateInputValue(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

type Draft = {
  title?: string;
  body?: string;
  email?: string;
  deliveryDate?: string;
};

function readDraft(): Draft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("dear-later-draft");
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function serializeEditor(root: HTMLElement): string {
  function walk(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? "";
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as HTMLElement;
    if (el.tagName === "BR") return "\n";

    const hl = el.dataset.hl;
    let inner = "";
    el.childNodes.forEach((child) => {
      inner += walk(child);
    });

    if (hl && isHighlightColor(hl) && inner) {
      return `[[hl:${hl}]]${inner}[[/hl]]`;
    }
    if ((el.tagName === "DIV" || el.tagName === "P") && el.previousSibling) {
      return `\n${inner}`;
    }
    return inner;
  }

  let result = "";
  root.childNodes.forEach((child) => {
    result += walk(child);
  });
  return result.replace(/\u00a0/g, " ").replace(/\u200b/g, "");
}

function populateEditor(root: HTMLElement, serialized: string) {
  root.replaceChildren();
  if (!serialized) return;
  const segments = parseHighlightSegments(serialized);
  for (const segment of segments) {
    const lines = segment.text.split("\n");
    lines.forEach((line, idx) => {
      if (idx > 0) root.appendChild(document.createElement("br"));
      if (!line) return;
      if (segment.color) {
        const span = document.createElement("span");
        span.dataset.hl = segment.color;
        span.className = `hl-${segment.color}`;
        span.textContent = line;
        root.appendChild(span);
      } else {
        root.appendChild(document.createTextNode(line));
      }
    });
  }
}

function todayKey() {
  return dateInputValue(new Date());
}

function readDailyUsed(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem("dear-later-daily-slots");
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date !== todayKey()) return 0;
    return Math.min(Math.max(Number(parsed.count ?? 0), 0), 5);
  } catch {
    return 0;
  }
}

function writeDailyUsed(count: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    "dear-later-daily-slots",
    JSON.stringify({ date: todayKey(), count: Math.min(Math.max(count, 0), 5) }),
  );
}

const emptySubscribe = () => () => {};

export default function WritePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  if (!isClient) {
    return (
      <PaperShell>
        <div className="mt-10 min-h-[420px]" />
      </PaperShell>
    );
  }
  return <WriteForm />;
}

function WriteForm() {
  const editorRef = useRef<HTMLDivElement>(null);
  const [draft] = useState<Draft | null>(() => readDraft());
  const [title, setTitle] = useState(draft?.title ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [email, setEmail] = useState(draft?.email ?? "");
  const [deliveryDate, setDeliveryDate] = useState(draft?.deliveryDate ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [sealedInfo, setSealedInfo] = useState<{ email: string; deliveryDate: string } | null>(null);
  const [error, setError] = useState("");
  const [activeHighlight, setActiveHighlight] = useState<HighlightColor | null>(null);
  const [usedToday, setUsedToday] = useState(() => readDailyUsed());

  useEffect(() => {
    fetch("/api/letters")
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { usedToday?: number };
        if (typeof data.usedToday === "number") {
          setUsedToday((prev) => {
            const next = Math.min(Math.max(prev, data.usedToday ?? 0), 5);
            writeDailyUsed(next);
            return next;
          });
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (editorRef.current && draft?.body) {
      populateEditor(editorRef.current, draft.body);
    }
  }, [draft?.body]);

  useEffect(() => {
    window.localStorage.setItem(
      "dear-later-draft",
      JSON.stringify({ title, body, email, deliveryDate }),
    );
  }, [title, body, email, deliveryDate]);

  function syncBodyFromEditor() {
    if (!editorRef.current) return;
    setBody(serializeEditor(editorRef.current));
  }

  function findHighlightSpan(node: Node | null): HTMLElement | null {
    let cur: Node | null = node;
    while (cur && cur !== editorRef.current) {
      if (cur instanceof HTMLElement && cur.dataset.hl) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  function createHighlightSpan(color: HighlightColor, text: string) {
    const span = document.createElement("span");
    span.dataset.hl = color;
    span.className = `hl-${color}`;
    span.textContent = text;
    return span;
  }

  function applyHighlight(color: HighlightColor | null) {
    const editor = editorRef.current;
    if (!editor) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) {
      setActiveHighlight(color);
      editor.focus();
      return;
    }

    const range = selection.getRangeAt(0);
    if (range.collapsed) {
      setActiveHighlight(color);
      // If clearing while cursor is inside a highlighted span, step outside it
      if (!color) {
        const currentSpan = findHighlightSpan(range.startContainer);
        if (currentSpan) {
          const afterRange = document.createRange();
          afterRange.setStartAfter(currentSpan);
          afterRange.collapse(true);
          const zwsp = document.createTextNode("\u200B");
          afterRange.insertNode(zwsp);
          afterRange.setStart(zwsp, 1);
          afterRange.collapse(true);
          selection.removeAllRanges();
          selection.addRange(afterRange);
        }
      }
      return;
    }

    const selectedText = range.toString();
    if (!selectedText) return;

    // Case 1: Selection is inside a single highlighted <span>
    const enclosingSpan = findHighlightSpan(range.commonAncestorContainer);
    if (enclosingSpan) {
      const spanColor = enclosingSpan.dataset.hl;
      const fullText = enclosingSpan.textContent ?? "";
      const preRange = document.createRange();
      preRange.selectNodeContents(enclosingSpan);
      preRange.setEnd(range.startContainer, range.startOffset);
      const beforeText = preRange.toString();

      const postRange = document.createRange();
      postRange.selectNodeContents(enclosingSpan);
      postRange.setStart(range.endContainer, range.endOffset);
      const afterText = postRange.toString();

      const fragment = document.createDocumentFragment();
      if (beforeText && spanColor && isHighlightColor(spanColor)) {
        fragment.appendChild(createHighlightSpan(spanColor, beforeText));
      } else if (beforeText) {
        fragment.appendChild(document.createTextNode(beforeText));
      }

      const middleNode = color
        ? createHighlightSpan(color, selectedText)
        : document.createTextNode(selectedText);
      fragment.appendChild(middleNode);

      if (afterText && spanColor && isHighlightColor(spanColor)) {
        fragment.appendChild(createHighlightSpan(spanColor, afterText));
      } else if (afterText) {
        fragment.appendChild(document.createTextNode(afterText));
      }

      if (fullText) {
        enclosingSpan.replaceWith(fragment);
        const nextRange = document.createRange();
        nextRange.selectNodeContents(middleNode);
        nextRange.collapse(false);
        selection.removeAllRanges();
        selection.addRange(nextRange);
      }
      setActiveHighlight(null);
      syncBodyFromEditor();
      return;
    }

    // Case 2: Selection spans plain text or multiple nodes
    range.deleteContents();
    const insertedNode = color
      ? createHighlightSpan(color, selectedText)
      : document.createTextNode(selectedText);
    range.insertNode(insertedNode);
    range.setStartAfter(insertedNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    setActiveHighlight(null);
    syncBodyFromEditor();
  }

  function chooseMonths(months: number) {
    const date = new Date();
    date.setMonth(date.getMonth() + months);
    setDeliveryDate(dateInputValue(date));
  }

  function chooseYears(years: number) {
    setDeliveryDate(dateInputValue(addYears(new Date(), years)));
  }

  async function sealLetter(event: FormEvent) {
    event.preventDefault();
    const plain = stripHighlightMarkup(body).trim();
    if (!plain || !email.trim() || !deliveryDate) return;
    setSubmitting(true);
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      const response = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, email, deliveryDate, timezone }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        if (response.status === 429) {
          setUsedToday(5);
          writeDailyUsed(5);
        }
        setError(data?.error ?? "We could not prepare the letter. Please try again.");
        return;
      }
      writeDailyUsed(usedToday + 1);
      setUsedToday((prev) => Math.min(prev + 1, 5));
      window.localStorage.removeItem("dear-later-draft");
      setSealedInfo({ email, deliveryDate });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const maxDate = addYears(new Date(), 50);

  if (sealedInfo) {
    return (
      <PaperShell>
        <SealAnimation
          email={sealedInfo.email}
          deliveryDate={sealedInfo.deliveryDate}
          onReset={() => {
            setSealedInfo(null);
            setTitle("");
            setBody("");
            setEmail("");
            setDeliveryDate("");
            setError("");
          }}
        />
      </PaperShell>
    );
  }

  return (
    <PaperShell>
      <form onSubmit={sealLetter} className="mt-8 sm:mt-10">
        <label className="sr-only" htmlFor="title">Letter title</label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="A title, if you'd like"
          className="mb-5 w-full border-0 bg-transparent p-0 text-sm text-muted outline-none placeholder:text-muted/70"
        />

        {/* Highlight toolbar */}
        <div
          className="mb-5 flex flex-wrap items-center gap-2 border-y border-hairline py-2.5 text-xs"
          role="toolbar"
          aria-label="Highlight text colors"
        >
          <span className="mr-1 text-muted">Highlight:</span>
          {HIGHLIGHT_COLORS.map((color) => {
            const active = activeHighlight === color.id;
            return (
              <button
                key={color.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyHighlight(active ? null : color.id);
                }}
                aria-label={`Highlight ${color.label}`}
                aria-pressed={active}
                title={`${color.label} (select text first, or click to type in color)`}
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                  active ? "scale-110 border-ink ring-2 ring-ink/20" : "border-transparent"
                }`}
                style={{ backgroundColor: color.swatch }}
              />
            );
          })}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyHighlight(null);
            }}
            className="ml-1 rounded-sm border border-hairline px-2 py-0.5 text-muted transition-colors hover:border-muted hover:text-ink"
          >
            Clear
          </button>
          <span className="ml-auto hidden text-[11px] text-muted sm:inline">
            Select text &amp; pick a color
          </span>
        </div>

        {/* Paper editor */}
        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-label="Your letter"
          contentEditable
          suppressContentEditableWarning
          data-placeholder="Dear future me,"
          onInput={syncBodyFromEditor}
          onKeyUp={() => {
            if (activeHighlight && editorRef.current) {
              const sel = window.getSelection();
              if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
                const node = sel.anchorNode;
                const parent = node?.parentElement;
                if (parent && parent.dataset.hl !== activeHighlight && editorRef.current.contains(parent)) {
                  const span = document.createElement("span");
                  span.dataset.hl = activeHighlight;
                  span.className = `hl-${activeHighlight}`;
                  span.textContent = "\u200B";
                  const range = sel.getRangeAt(0);
                  range.insertNode(span);
                  range.setStart(span.firstChild!, 1);
                  range.collapse(true);
                  sel.removeAllRanges();
                  sel.addRange(range);
                }
              }
            }
          }}
          className="letter-editor min-h-[340px] w-full whitespace-pre-wrap border-0 bg-transparent p-0 font-serif text-[20px] leading-[1.75] tracking-[-0.01em] outline-none sm:min-h-[420px] sm:text-[21px]"
        />

        <section className="mt-10 border-t border-hairline pt-7" aria-labelledby="delivery-heading">
          <h2 id="delivery-heading" className="font-serif text-xl">When should it arrive?</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["6 months", () => chooseMonths(6)],
              ["1 year", () => chooseYears(1)],
              ["5 years", () => chooseYears(5)],
              ["10 years", () => chooseYears(10)],
            ].map(([label, choose]) => (
              <button
                type="button"
                key={String(label)}
                onClick={choose as () => void}
                className="min-h-11 rounded-sm border border-hairline px-3 text-sm transition-colors hover:border-muted"
              >
                {String(label)}
              </button>
            ))}
          </div>

          <label className="mt-5 block text-sm text-muted" htmlFor="delivery-date">
            Or choose any date
          </label>
          <input
            id="delivery-date"
            type="date"
            value={deliveryDate}
            min={dateInputValue(tomorrow)}
            max={dateInputValue(maxDate)}
            onChange={(event) => setDeliveryDate(event.target.value)}
            required
            className="mt-2 h-11 w-full rounded-sm border border-hairline bg-transparent px-3 outline-none focus:border-wax"
          />

          <label className="mt-6 block text-sm text-muted" htmlFor="email">Your email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="mt-2 h-12 w-full rounded-sm border border-hairline bg-transparent px-3 outline-none placeholder:text-muted/60 focus:border-wax"
          />

          <button
            type="submit"
            disabled={submitting || usedToday >= 5 || !stripHighlightMarkup(body).trim() || !email || !deliveryDate}
            className="mt-6 h-12 w-full rounded-sm bg-wax px-6 text-sm font-medium text-[#fffaf2] transition-opacity disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
          >
            {submitting ? "Sealing..." : usedToday >= 5 ? "Come back tomorrow" : "Seal letter"}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-sm text-wax">
              {error}
            </p>
          )}
          <p className="mt-4 pr-16 text-xs leading-5 text-muted">
            We&apos;ll send a confirmation link first. Nothing is sealed until you open it.
          </p>
          <div className="mt-6 max-w-sm">
            <SlotsCard used={usedToday} maxSlots={5} />
          </div>
        </section>
      </form>
    </PaperShell>
  );
}
