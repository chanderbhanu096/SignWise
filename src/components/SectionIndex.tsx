// A pinned row of jump buttons for the long screens. Buttons, not #anchors: the
// address bar's hash already names the screen, and a section link would replace
// it. A collapsed <details> section is opened before it is scrolled to.

export type IndexItem = { id: string; label: string };

export function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el instanceof HTMLDetailsElement) el.open = true;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  const focusTarget = el.querySelector<HTMLElement>("h2, summary") ?? el;
  if (!focusTarget.hasAttribute("tabindex") && focusTarget.tagName !== "SUMMARY") focusTarget.setAttribute("tabindex", "-1");
  focusTarget.focus({ preventScroll: true });
}

export function SectionIndex({ items, label }: { items: IndexItem[]; label: string }) {
  if (items.length < 2) return null;
  return (
    <nav className="sec-index" aria-label={label}>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => jumpTo(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
