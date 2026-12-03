"use client";

// Home hero: a "live camera" view of the 7 animals the AI model recognises.
// One large photo changes every few seconds, framed like a field-camera feed with a green
// detection box, and a row of thumbnails shows all 7 animals. Edit the list in ./site-content.ts.

import { useEffect, useState } from "react";
import Image from "next/image";
import { DETECTABLE_ANIMALS } from "./site-content";

const STEP_MS = 2600;

const CSS = `
/* card */
.dz .ar-wrap { width:100%; max-width:460px; margin:0 0 0 auto; background:#fff; border:1px solid rgba(20,83,45,.12); border-radius:28px;
               padding:clamp(14px, 2vw, 20px); box-shadow:0 20px 50px rgba(20,83,45,.18); }
@media (min-width: 960px) { .dz .ar-wrap { margin-right:calc(var(--gutter) * -0.6); } }
@media (max-width: 959px) { .dz .ar-wrap { margin:0 auto; } }
.dz .ar-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin:0 2px 12px; }
.dz .ar-head span { font-size:12.5px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#14532D; }
.dz .ar-head i { font-style:normal; display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:600; color:#14532D;
                 background:#DCFCE7; padding:4px 10px; border-radius:999px; white-space:nowrap; }
.dz .ar-head i::before { content:""; width:7px; height:7px; border-radius:50%; background:#16A34A; animation:ar-blink 1.4s infinite; }

/* camera feed */
.dz .ar-feed { position:relative; aspect-ratio:4/3; border-radius:18px; overflow:hidden; background:#0B1A11; isolation:isolate; }
.dz .ar-shot { position:absolute; inset:0; opacity:0; transform:scale(1.06); transition:opacity .7s ease, transform 3.2s ease; }
.dz .ar-shot.on { opacity:1; transform:scale(1); }
.dz .ar-shot img { object-fit:cover; }
.dz .ar-feed::after { content:""; position:absolute; inset:0; pointer-events:none; z-index:2;
  background:linear-gradient(180deg, rgba(0,0,0,.45), transparent 28%, transparent 70%, rgba(0,0,0,.5)),
             repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 3px); }
.dz .ar-scan { position:absolute; left:0; right:0; height:30%; z-index:2; pointer-events:none;
  background:linear-gradient(180deg, transparent, rgba(74,222,128,.18), transparent); animation:ar-scan 2.6s linear infinite; }
.dz .ar-hud { position:absolute; left:12px; right:12px; top:10px; z-index:3; display:flex; justify-content:space-between; align-items:center;
  color:#fff; font:600 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing:.06em; text-shadow:0 1px 4px rgba(0,0,0,.6); }
.dz .ar-hud .rec { display:inline-flex; align-items:center; gap:6px; }
.dz .ar-hud .rec::before { content:""; width:9px; height:9px; border-radius:50%; background:#EF4444; animation:ar-blink 1s infinite; }
/* detection box */
.dz .ar-box { position:absolute; inset:27% 18% 25% 18%; z-index:3; pointer-events:none; animation:ar-lock .6s cubic-bezier(.2,.8,.2,1) both; }
.dz .ar-box i { position:absolute; width:22%; height:22%; border:3px solid #4ADE80; filter:drop-shadow(0 0 6px rgba(74,222,128,.8)); }
.dz .ar-box i:nth-child(1) { left:0; top:0; border-right:0; border-bottom:0; border-top-left-radius:8px; }
.dz .ar-box i:nth-child(2) { right:0; top:0; border-left:0; border-bottom:0; border-top-right-radius:8px; }
.dz .ar-box i:nth-child(3) { left:0; bottom:0; border-right:0; border-top:0; border-bottom-left-radius:8px; }
.dz .ar-box i:nth-child(4) { right:0; bottom:0; border-left:0; border-top:0; border-bottom-right-radius:8px; }
.dz .ar-box b { position:absolute; left:0; top:-30px; background:#4ADE80; color:#052E16; font-size:13px; font-weight:700; padding:4px 10px; border-radius:6px; white-space:nowrap; }
.dz .ar-alert { position:absolute; left:12px; right:12px; bottom:12px; z-index:3; display:flex; align-items:center; gap:10px;
  background:rgba(255,255,255,.94); border-radius:12px; padding:8px 12px; box-shadow:0 8px 20px rgba(0,0,0,.25); animation:ar-pop .5s .25s cubic-bezier(.2,.8,.2,1) both; }
.dz .ar-alert .tick { flex-shrink:0; width:26px; height:26px; border-radius:50%; background:#16A34A; color:#fff; display:flex; align-items:center; justify-content:center; }
.dz .ar-alert b { display:block; font-size:14px; color:#0B2A17; line-height:1.2; }
.dz .ar-alert small { display:block; font-size:12px; color:#4A5650; line-height:1.3; }

/* thumbnails */
.dz .ar-thumbs { list-style:none; margin:12px 0 0; padding:0; display:grid; grid-template-columns:repeat(7, minmax(0,1fr)); gap:6px; }
.dz .ar-thumbs button { width:100%; padding:0; border:0; background:none; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:4px; font:inherit; }
.dz .ar-thumbs .ph { position:relative; width:100%; aspect-ratio:1/1; border-radius:12px; overflow:hidden; background:#EEF2EF;
  box-shadow:0 0 0 2px transparent; transition:box-shadow .3s, transform .3s, filter .3s; filter:grayscale(.35); }
.dz .ar-thumbs .ph img { object-fit:cover; }
.dz .ar-thumbs button:hover .ph { transform:translateY(-2px); filter:none; }
.dz .ar-thumbs .on .ph { box-shadow:0 0 0 3px #16A34A, 0 6px 14px rgba(22,163,74,.35); filter:none; transform:translateY(-2px); }
.dz .ar-thumbs span { font-size:11px; font-weight:600; color:#4A5650; line-height:1.1; text-align:center; }
.dz .ar-thumbs .on span { color:#15803D; }
.dz .ar-note { margin:12px auto 0; max-width:26rem; text-align:center; font-size:14px; line-height:1.45; color:#4A5650; }
@media (max-width: 420px) {
  .dz .ar-thumbs { grid-template-columns:repeat(4, minmax(0,1fr)); }
  .dz .ar-hud { font-size:10.5px; }
}

@keyframes ar-blink { 50% { opacity:.25; } }
@keyframes ar-scan { from { top:-30%; } to { top:100%; } }
@keyframes ar-lock { from { opacity:0; transform:scale(1.15); } to { opacity:1; transform:none; } }
@keyframes ar-pop { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
@media (prefers-reduced-motion: reduce) {
  .dz .ar-scan, .dz .ar-hud .rec::before, .dz .ar-head i::before { animation:none; }
  .dz .ar-shot { transition:opacity .2s; transform:none; }
}
`;

function Tick() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function useClock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const f = () => setNow(new Date().toLocaleTimeString("en-GB", { hour12: false }));
    f();
    const t = setInterval(f, 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function AnimalRing() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = DETECTABLE_ANIMALS.length;
  const clock = useClock();

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setActive((i) => (i + 1) % n), STEP_MS);
    return () => clearInterval(t);
  }, [n, paused]);

  // After a visitor picks an animal, wait a little before playing again.
  useEffect(() => {
    if (!paused) return;
    const t = setTimeout(() => setPaused(false), 6000);
    return () => clearTimeout(t);
  }, [paused, active]);

  const current = DETECTABLE_ANIMALS[active];

  return (
    <div className="ar-wrap">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="ar-head">
        <span>What Dakzin recognises</span>
        <i>Live detection</i>
      </div>

      <div className="ar-feed" role="img" aria-label={`Example detection: ${current.name}`}>
        {DETECTABLE_ANIMALS.map((a, i) =>
          a.photo ? (
            <div key={a.name} className={`ar-shot${i === active ? " on" : ""}`} aria-hidden="true">
              <Image src={a.photo} alt="" fill unoptimized priority={i < 2} sizes="460px" />
            </div>
          ) : null
        )}
        <div className="ar-scan" aria-hidden="true" />
        <div className="ar-hud" aria-hidden="true">
          <span className="rec">REC · Field camera 01</span>
          <span>{clock}</span>
        </div>
        <div className="ar-box" key={`box-${active}`} aria-hidden="true">
          <i /><i /><i /><i />
          <b>{current.name}</b>
        </div>
        <div className="ar-alert" key={`alert-${active}`} aria-live="polite">
          <span className="tick"><Tick /></span>
          <span>
            <b>{current.name} detected</b>
            <small>{current.kind === "Livestock" ? "Livestock · farmer notified" : "Wild animal · farmer alerted, repellent on"}</small>
          </span>
        </div>
      </div>

      <ul className="ar-thumbs" aria-label={`The ${n} animals the system can detect`}>
        {DETECTABLE_ANIMALS.map((a, i) => (
          <li key={a.name} className={i === active ? "on" : undefined}>
            <button type="button" onClick={() => { setActive(i); setPaused(true); }} aria-pressed={i === active} aria-label={`Show ${a.name}`}>
              <span className="ph">
                {a.photo && <Image src={a.photo} alt="" fill unoptimized sizes="64px" />}
              </span>
              <span>{a.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="ar-note">
        DakzinAI can now accurately detect seven different species: five crop-raiding wild animals,
        plus cattle and horses.
      </p>
    </div>
  );
}
