"use client";

// /news — DakzinAI project news & updates. Stories are edited in ./news-content.ts.
// Layout: all stories are grouped by year on a timeline; the newest one is marked "Latest".

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SiteShell, PageHero, CtaBand, MoreLink } from "./site";
import { NEWS_INTRO, NEWS_ITEMS, NEWS_CATEGORIES, type NewsCategory, type NewsItem } from "./news-content";

const CSS = `
/* filter */
.dz .nf-filter { display:flex; flex-wrap:wrap; gap:10px; margin-top:24px; }
.dz .nf-filter button { min-height:40px; display:inline-flex; align-items:center; gap:8px; border:1.5px solid var(--dz-dark-line-strong); background:none;
                        color:var(--dz-on-dark); border-radius:999px; padding:6px 16px; font:inherit; font-size:15px; font-weight:600; cursor:pointer; }
.dz .nf-filter button:hover { border-color:var(--dz-highlight); }
.dz .nf-filter button[aria-pressed="true"] { background:var(--dz-primary); border-color:var(--dz-primary); color:var(--dz-primary-fg); }
.dz .nf-filter .count { font-size:13px; opacity:.8; }

/* shared story parts */
.dz .ns-meta { display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; font-size:14px; color:var(--dz-muted); }
.dz .ns-tag { font-size:13px; font-weight:600; padding:3px 10px; border-radius:999px; background:var(--dz-brand-soft); color:#14532D; }
.dz .ns-place { display:inline-flex; align-items:center; gap:5px; }
.dz .ns-lead { margin:0; color:var(--dz-ink); }
.dz .ns-body p { margin:0 0 12px; color:var(--dz-muted); }
.dz .ns-body p:last-child { margin-bottom:0; }
/* info boxes flow to fill each row (1, 2 or 4 per row), so there are never empty cells */
.dz .ns-facts { margin:0; display:flex; flex-wrap:wrap; background:var(--dz-alt);
                border:1px solid var(--dz-line); border-radius:12px; overflow:hidden; }
.dz .ns-facts div { flex:1 1 220px; background:var(--dz-alt); padding:12px 14px; border-right:1px solid var(--dz-line); border-bottom:1px solid var(--dz-line); margin:0 -1px -1px 0; }
.dz .ns-facts dt { font-size:12px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--dz-brand-text); margin:0 0 2px; }
.dz .ns-facts dd { margin:0; font-size:15px; font-weight:600; color:var(--dz-ink); line-height:1.4; }
.dz .ns-toggle { align-self:flex-start; display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:0; border:0; background:none;
                 font:inherit; font-weight:600; color:var(--dz-brand-text); cursor:pointer; }
.dz .ns-toggle:hover { text-decoration:underline; text-underline-offset:4px; }
.dz .ns-toggle svg { transition:transform .2s; }
.dz .ns-toggle[aria-expanded="true"] svg { transform:rotate(180deg); }
/* photos are never enlarged beyond their real size, so they stay sharp */
.dz .ns-img { width:auto; max-width:100%; height:240px; object-fit:cover; border-radius:12px; display:block; }
/* when "Read full story" is open, show the whole picture (no cropping) */
.dz .ns.open .ns-img { width:auto; max-width:100%; height:auto; aspect-ratio:auto; object-fit:contain; }
/* photo + info table side by side; the table drops below when the photo fills the row (and on phones) */
.dz .ns-media { display:flex; flex-wrap:wrap; gap:16px; align-items:stretch; }
.dz .ns-media > .ns-facts { flex:1 1 300px; align-content:stretch; }
.dz .ns-zoom { display:block; flex:0 1 auto; width:fit-content; max-width:100%; padding:0; border:0; background:none; cursor:zoom-in;
  border-radius:12px; position:relative; overflow:hidden; }
.dz .ns-zoom .ns-img { border-radius:0; }
/* very wide pictures (e.g. two photos side by side) stretch across the full width */
.dz .ns-media.wide > .ns-zoom { width:100%; }
.dz .ns-media.wide .ns-img { width:100%; height:auto; }
.dz .ns-zoom::after { content:"⤢ View full image"; position:absolute; z-index:2; right:10px; bottom:10px; font-size:12.5px; font-weight:600; color:#fff;
  background:rgba(0,0,0,.55); padding:4px 10px; border-radius:999px; opacity:0; transition:opacity .2s; }
.dz .ns-zoom:hover::after, .dz .ns-zoom:focus-visible::after { opacity:1; }
@media (hover: none) { .dz .ns-zoom::after { opacity:1; } }
/* full-image viewer */
.lb { position:fixed; top:0; left:0; width:100vw; height:100vh; height:100dvh; z-index:2147483000; box-sizing:border-box; font-family:inherit; background:rgba(5,12,8,.95); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center;
  padding:56px 16px 24px; animation:lb-in .2s ease; cursor:zoom-out; }
.lb img { display:block; max-width:min(100%, 1400px); max-height:100%; width:auto; height:auto; object-fit:contain; border-radius:10px; box-shadow:0 20px 60px rgba(0,0,0,.5); cursor:default; }
.lb-close { position:absolute; top:12px; right:14px; width:42px; height:42px; border-radius:50%; border:0; background:rgba(255,255,255,.15);
  color:#fff; font-size:26px; line-height:1; cursor:pointer; }
.lb-close:hover { background:rgba(255,255,255,.3); }
.lb-cap { position:absolute; left:16px; right:70px; top:20px; color:#E5E7EB; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
@keyframes lb-in { from { opacity:0; } to { opacity:1; } }

/* featured (latest) story */
.dz .nf-feature { display:grid; grid-template-columns:minmax(0,1fr); background:#fff; border:1px solid var(--dz-line); border-radius:20px; overflow:hidden; scroll-margin-top:24px; }
@media (min-width: 900px) { .dz .nf-feature { grid-template-columns:300px minmax(0,1fr); } .dz .nf-feature.has-img { grid-template-columns:minmax(0,1fr); } }
/* when the story has a picture: one column, like the stories below (title, picture, text) */
.dz .nf-feature.has-img .nf-main { gap:14px; }
.dz .nf-latest { font-size:13px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#15803D; }
.dz .nf-img { width:100%; max-width:820px; height:auto; display:block; border-radius:14px; }
/* when the story has a picture, it replaces the dark green panel */
.dz .nf-side.img { position:relative; padding:0; background:var(--dz-dark); justify-content:flex-start; gap:0; }
.dz .nf-side.img .pic { width:100%; aspect-ratio:718/405; background-size:cover; background-position:center; }

.dz .nf-side.img .over { position:relative; display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; padding:16px 22px 20px; color:#fff; flex:1; align-content:flex-start; }
.dz .nf-side.img .label { color:#86EFAC; }
.dz .nf-side.img .date { font-size:clamp(18px, 1.8vw, 24px); }
.dz .nf-side.img .place { color:#E5E7EB; font-size:14px; flex-basis:100%; }
.dz .nf-side { background:var(--dz-dark); color:var(--dz-on-dark); padding:28px; display:flex; flex-direction:column; gap:12px; }
.dz .nf-side .label { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--dz-highlight); }
.dz .nf-side .date { font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:clamp(28px, 3vw, 40px); line-height:1.05; }
.dz .nf-side .place { display:flex; align-items:flex-start; gap:6px; color:var(--dz-on-dark-muted); font-size:15px; }
.dz .nf-side .ns-tag { align-self:flex-start; background:var(--dz-primary); color:var(--dz-primary-fg); }
.dz .nf-main { padding:28px clamp(20px, 3vw, 40px); display:flex; flex-direction:column; gap:16px; }
.dz .nf-main h2 { margin:0; font-size:clamp(24px, 2.4vw, 32px); line-height:1.15; }

/* year timeline */
.dz .ny { display:grid; grid-template-columns:minmax(0,1fr); gap:12px 40px; margin-top:56px; }
@media (min-width: 900px) { .dz .ny { grid-template-columns:140px minmax(0,1fr); } }
.dz .ny:first-of-type { margin-top:0; }
.dz .ns.latest { border-color:#86EFAC; border-top-color:#16A34A; box-shadow:0 12px 34px rgba(20,83,45,.12); }
.dz .ny-year { font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:clamp(32px, 4vw, 48px); line-height:1; color:var(--dz-brand-text); }
@media (min-width: 900px) { .dz .ny-year { position:sticky; top:24px; align-self:start; } }
.dz .ny-list { list-style:none; margin:0; padding:0 0 0 28px; border-left:3px solid #BBF7D0; display:flex; flex-direction:column; gap:36px; }
.dz .ny-list > li { position:relative; }
@media (max-width: 640px) { .dz .ny-list { padding-left:18px; } .dz .ny-list > li::before { left:-27px; width:13px; height:13px; } .dz .ns { padding:18px; } .dz .ns-img { width:100%; height:auto; aspect-ratio:auto; } .dz .ns-zoom { width:100%; } }
.dz .ny-list > li::before { content:""; position:absolute; left:-37px; top:26px; width:15px; height:15px; border-radius:50%; background:var(--dz-primary); box-shadow:0 0 0 4px var(--dz-bg); }
/* each story is a clearly separate card: green accent on top, soft shadow */
.dz .ns { background:#fff; border:1px solid #D7E5DC; border-top:4px solid #16A34A; border-radius:16px; padding:24px 26px; display:flex; flex-direction:column; gap:14px; scroll-margin-top:24px;
  box-shadow:0 6px 22px rgba(20,83,45,.07); }
.dz .ns h3 { margin:0; font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:clamp(22px, 2.2vw, 27px); line-height:1.22; color:#0B2A17; letter-spacing:-.01em; }
.dz .ns:target, .dz .nf-feature:target { outline:3px solid #86EFAC; outline-offset:2px; }

.dz .n-empty { color:var(--dz-muted); }
`;

function PinIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

interface StoryPartsProps {
  item: NewsItem;
  open: boolean;
  onToggle: () => void;
  latest?: boolean;
  onZoom?: (src: string, title: string) => void;
}

function Facts({ item }: { item: NewsItem }) {
  return (
    <dl className="ns-facts">
      {item.facts.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MoreText({ item, open, onToggle }: StoryPartsProps) {
  if (item.body.length === 0) return null;
  const bodyId = `${item.id}-more`;
  return (
    <>
      {open && (
        <div className="ns-body" id={bodyId}>
          {item.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      <button type="button" className="ns-toggle" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        {open ? "Show less" : "Read full story"} <ChevronIcon />
      </button>
    </>
  );
}

function Story(props: StoryPartsProps) {
  const { item } = props;
  // A picture more than twice as wide as it is tall (two photos side by side) fills the full width.
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [wide, setWide] = useState(false);
  const checkWide = () => {
    const img = imgRef.current;
    if (img && img.naturalWidth) setWide(img.naturalWidth / img.naturalHeight > 2);
  };
  useEffect(checkWide, [item.image]);
  return (
    <article className={`ns${props.latest ? " latest" : ""}${props.open ? " open" : ""}`} id={item.id} aria-labelledby={`${item.id}-title`}>
      <div className="ns-meta">
        {props.latest && <span className="nf-latest">Latest</span>}
        <span className="ns-tag">{item.category}</span>
        <time>{item.date}</time>
        <span className="ns-place">
          <PinIcon /> {item.place}
        </span>
      </div>
      <h3 id={`${item.id}-title`}>{item.title}</h3>
      {item.image ? (
        <div className={`ns-media${wide ? " wide" : ""}`}>
        <button type="button" className="ns-zoom" onClick={() => props.onZoom?.(item.image!, item.title)} aria-label={`View full image: ${item.title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imgRef} className="ns-img" src={item.image} alt="" onLoad={checkWide} />
        </button>
        <Facts item={item} />
        </div>
      ) : (
        <Facts item={item} />
      )}
      <p className="ns-lead">{item.lead}</p>
      <MoreText {...props} />
    </article>
  );
}

export function NewsPage() {
  const [filter, setFilter] = useState<NewsCategory | "All">("All");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState<{ src: string; title: string } | null>(null);

  // Full-image viewer: Esc closes it, and the page behind does not scroll while it is open.
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(null); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [zoom]);

  // Opening /news#some-story expands that story and scrolls to it.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || !NEWS_ITEMS.some((n) => n.id === id)) return;
    setOpenIds(new Set([id]));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, []);

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const shown = filter === "All" ? NEWS_ITEMS : NEWS_ITEMS.filter((n) => n.category === filter);
  const latestId = shown[0]?.id;

  const groups = new Map<number, NewsItem[]>();
  shown.forEach((n) => groups.set(n.year, [...(groups.get(n.year) ?? []), n]));
  const years = Array.from(groups.entries());

  const counts = (c: NewsCategory | "All") => (c === "All" ? NEWS_ITEMS.length : NEWS_ITEMS.filter((n) => n.category === c).length);
  const categories = NEWS_CATEGORIES.filter((c) => counts(c) > 0);

  return (
    <SiteShell
      hero={
        <PageHero crumb="News" eyebrow="News & updates" title={NEWS_INTRO.title} lead={NEWS_INTRO.lead}>
          <div className="nf-filter" role="group" aria-label="Filter news by category">
            {(["All", ...categories] as const).map((c) => (
              <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                {c} <span className="count">{counts(c)}</span>
              </button>
            ))}
          </div>
        </PageHero>
      }
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <section className="wrap block">
        {shown.length === 0 ? (
          <p className="n-empty">No updates in this category yet.</p>
        ) : (
          <>
            {years.map(([year, items]) => (
              <section className="ny" key={year} aria-label={`${year} news`}>
                <h2 className="ny-year">{year}</h2>
                <ol className="ny-list">
                  {items.map((n) => (
                    <li key={n.id}>
                      <Story item={n} latest={n.id === latestId} open={openIds.has(n.id)} onToggle={() => toggle(n.id)} onZoom={(src, title) => setZoom({ src, title })} />
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </>
        )}

        <div style={{ marginTop: 40 }}>
          <MoreLink href="/milestones">See the project phases in Project milestones</MoreLink>
        </div>
      </section>

      {zoom && createPortal(
        <div className="lb" role="dialog" aria-modal="true" aria-label={zoom.title} onClick={() => setZoom(null)}>
          <span className="lb-cap">{zoom.title}</span>
          <button type="button" className="lb-close" onClick={() => setZoom(null)} aria-label="Close" autoFocus>×</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom.src} alt={zoom.title} onClick={(e) => e.stopPropagation()} />
        </div>,
        document.body
      )}

      <CtaBand />
    </SiteShell>
  );
}
