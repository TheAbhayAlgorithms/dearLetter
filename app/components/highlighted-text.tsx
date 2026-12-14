import { parseHighlightSegments } from "@/lib/highlights";

export function HighlightedText({ text }: { text: string }) {
  const segments = parseHighlightSegments(text);
  return (
    <>
      {segments.map((segment, index) =>
        segment.color ? (
          <span key={index} className={`hl-${segment.color}`}>
            {segment.text}
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
