---
name: premium-frontend-design
description: Guidance for building distinctive, premium, motion-rich frontend UI — landing pages, e-commerce storefronts, portfolios, dashboards, and marketing sites — that avoids generic "AI-slop" defaults (purple gradients, glassmorphism, emoji icons, un-triggered loops). Use this whenever building or redesigning a UI, writing a frontend PRD, picking component patterns, choosing animation/motion approach, or when the user references premium aesthetics, cinematic motion, anti-slop design, or names any of: unlumen, shapefactory, bklit, dark.design, reactbits, GSAP, Framer Motion, Lenis. Also trigger for any request to make a site "feel premium," "less templated," "more animated," or "not look AI-generated."
---

# Premium Frontend Design

Approach every UI task as the design lead at a small studio that gives each client a visual identity nobody could mistake for a template. The client has already rejected generic output and is paying for a distinctive point of view **plus** motion craft. This skill combines two things: (1) a design-judgment process for avoiding generic defaults, and (2) a curated reference map of where to source specific interaction patterns, backgrounds, and typography inspiration.

## 1. Ground it in the subject

Before designing anything, pin down: what is this actually selling or communicating, who is it for, and what's the page's single job? Pull from the subject's own material world — its textures, instruments, vernacular — rather than reaching for generic "tech startup" or "SaaS" visual tropes regardless of the brief. A crystal/jewellery brand does not look like a fintech dashboard; a hackathon tool does not look like a boutique hotel.

## 2. The three defaults to avoid

Generic AI-generated design clusters around three looks. Name them so you can catch yourself reaching for one out of habit rather than choice:

1. **Warm cream + high-contrast serif + terracotta accent** (near `#F4F1EA` / `#D97757`) — the "Claude-brand" look. Fine only if the brief specifically calls for warm editorial minimalism.
2. **Near-black background + single acid-green or vermilion accent** — the "dark SaaS" look.
3. **Broadsheet layout**: hairline rules, zero border-radius, dense newspaper columns.

None are wrong in isolation — they're wrong when they appear *by default*, regardless of subject. If the brief pins down a direction (a client's brand colors, a stated theme like "gold and white"), that direction always wins over these defaults.

## 3. Hard anti-slop rules (non-negotiable)

- No emoji used as icons, anywhere.
- No purple-to-pink or purple-to-blue gradients as a default accent.
- No un-motivated glassmorphism (blur + `white/10` panel with no other identity behind it).
- No un-triggered infinite-loop animations (constantly pulsing/spinning elements with no user action or scroll trigger behind them).
- No numbered markers (01 / 02 / 03) on content that isn't a real sequence — a category grid or feature list is not a process.
- 60fps target on mid-range Android; animate only `transform`/`opacity`, never `box-shadow`/`width`/`top`.
- Full `prefers-reduced-motion` support — every animation needs a static fallback, not just a shorter duration.
- No fabricated stats, testimonials, or social proof.

## 4. Process: plan → critique → build → critique again

**Pass 1 — Design plan.** Before writing code, produce a compact token system:
- **Color**: 4–6 named hex values with roles (background, text, primary accent, secondary accent, borders, states).
- **Type**: 2–3 typefaces by role — a characterful display face used with restraint, a neutral body face, and optionally a utility/mono face for data (prices, specs, timestamps, SKUs).
- **Layout**: a one-sentence concept per key section, sketched as ASCII wireframes if useful.
- **Signature**: the one memorable element this build will be remembered by — tied to the subject, not decorative for its own sake (e.g., a thread motif for a jewellery brand, a circuit-trace motif for hardware).

**Pass 2 — Critique against the brief.** For every token/decision, ask: would I produce this same choice for a different, unrelated brief? If yes, it's a default, not a decision — revise it and note what changed and why.

**Pass 3 — Build.** Follow the revised plan exactly. Spend boldness in one place (the signature element); keep everything else disciplined. Take Chanel's advice: before shipping, remove one accessory.

## 5. Motion principles

- One orchestrated moment per page beats scattered effects — pick a hero load sequence, a scroll-triggered reveal chain, or a signature micro-interaction, not all three diluted.
- Motion should be scroll-*triggered*, not scroll-*jacked* — use IntersectionObserver-based reveals; never hijack native scroll.
- Background atmosphere (gradient meshes, particle drift) should move at near-imperceptible amplitude — if it reads as "spinning" or "pulsing," it's too loud.
- Every interactive element (buttons, cards, badges) gets purposeful micro-interaction; every ambient/background element gets restraint.

## 6. Reference map — where to source what

Use these as pattern libraries, not literal style targets. Borrow interaction logic and execution quality; always restyle into the current brief's own token system.

| Reference | What to take | What NOT to take |
|---|---|---|
| **[ui.unlumen.com](https://ui.unlumen.com/)** | Motion-driven component *patterns*: magnetic buttons, floating tooltips, glow badges, tilt cards, shimmer skeletons, progressive blur, text reveal, count-up numbers, scramble text. Built with TypeScript/Tailwind/Motion, installable via shadcn CLI. Best source for **interaction timing/easing craft**. | Its literal visual style (colors, spacing) — always restyle in the brief's tokens. |
| **[reactbits.dev](https://reactbits.dev/)** | Large open-source library of animated/interactive React components — backgrounds (particles, aurora, waves), text animations, general animated UI blocks. Good complement to Unlumen for **background atmosphere and text-entrance effects** specifically. Copy-paste/customizable, not a hard dependency. | Using multiple loud background effects at once — pick one atmosphere treatment per page, not a showcase of everything available. |
| **[gradient.shapefactory.co](https://gradient.shapefactory.co/)** | Soft, organic gradient mesh generation for **ambient backdrops only** — hero atmosphere, section dividers, low-amplitude motion. | Applying loud/saturated gradients directly to buttons, cards, or text — this is the #1 slop tell (see Rule 2 above). |
| **[bklit.com](https://bklit.com/)** | Confident oversized typography treatment, clean grid rhythm, section-transition pacing — a reference for **type-as-hero** and layout confidence. | Its literal brand palette. |
| **[dark.design](https://www.dark.design/)** | A curated *gallery* of dark-themed sites (basement.studio, GSAP.com, Railway, Osmo, etc.), not one aesthetic. Use it to study **cinematic hero confidence and restrained scroll-motion pacing** at the level of the best-in-class sites it indexes. | Don't treat "dark.design" as meaning "make it dark" — if the brief specifies a light/other palette, translate the *execution quality*, not the literal color key. |

## 7. Writing in design

Words are design material, not decoration. Write from the end user's side of the screen — name things by what people control, not how the system is built. Use active voice: a button that says "Save changes" produces a toast that says "Changed saved," never a mismatched verb. Errors explain what happened and how to fix it, without apologizing. Empty states are an invitation to act, not a dead end. Be specific over clever.

## 8. Handoff format (PRD → prompt workflow)

When this skill is used to produce a PRD (rather than code directly), structure it as:
1. Context/problem — what's wrong with the current state and why it matters.
2. Reference table (per §6) — mapped explicitly to what's being borrowed and what's being avoided.
3. Design tokens (§4, Pass 1) — color, type, layout, signature.
4. Page-by-page spec — hero, key sections, component behavior, motion notes per section.
5. Component inventory — mapped to source library patterns, explicitly marked "restyled, not imported."
6. Anti-slop checklist (§3) as a literal checkbox list to verify before shipping.
7. Open questions — anything blocking implementation (real content, real stats, scope boundaries).

Keep each downstream implementation prompt (e.g. to Antigravity, Claude Code, or another coding agent) scoped to one component or page section at a time, referencing the relevant PRD section number — this keeps diffs reviewable and keeps the agent from improvising outside the token system.
