# IncidentSutra AI - logo and brand specification (v1.0)

**Repo / product:** shahvatsalofficial/IncidentSutra-AI (CLI v0.2.2, npm `incidentsutra`). Files: Google Drive, Work / Open-Source / IncidentSutra AI (svg, png, jpeg, ico, brand-tokens, brand-kit.html). Same family as the other Sutra packages (rounded square, stitched seam, thread idea). Own colour family: **incident blue (ocean/cyan)**.

## Concept
IncidentSutra = one incident, **several competing hypotheses, none confirmed**. The mark is a rounded screen frame with a stitched (dashed) seam. Inside: a solid **timeline** that runs into an **incident node** (a filled dot with a soft pulse ring), then a **dashed thread forks into three open rings** (the hypotheses, still unconfirmed: open, not ticked). Solid = known facts. Dashed = reasoning. Open ring = not proven. It reads at 16 px (favicon version: bar, node and three dots), is calm and precise, and avoids siren, bell, shield, magnifier and robot clichés.

## Geometry (64 x 64 grid)
- Frame: 64 x 64, radius 15, gradient 135 degrees #0A5A88 to #0E8DB8.
- Seam: inset 4.5, 55 x 55, radius 11, stroke 1.2, dash 2.6 / 3.4, Ice at 50% (round caps).
- Timeline: M10 32 H20.2, stroke 3.4, round caps, white.
- Incident node: circle (28,32) r4.4 white; pulse ring r7.6 stroke 1.6, Ice at 55%.
- Fork thread: M33.2 32 C41 32 42 17 49.6 17 / H49.6 / C41 32 42 47 49.6 47, stroke 2.4, dash 2.4 / 3, round caps, Ice.
- Hypotheses: three rings at x=53, y=17, 32, 47; r3.2, stroke 2.2, Ice.
- Small size (favicon, under 24 px): no seam, no dashes. Timeline stroke 6, node r8 at (26,32), three solid dots r5 at x=50, y=15/32/49, connectors stroke 4.
- Glyph only (no frame): viewBox 7 11 53 42.
- Maskable / app icons: full-bleed square, content scaled to 80%.

## Colours
| Name | Hex | Use | Contrast |
|---|---|---|---|
| Incident Blue | #0A5A88 | Primary; links and buttons on light | white on Blue 7.42:1; Blue on Paper 7.06:1 |
| Pulse Cyan | #0E8DB8 | Gradient end; large graphics only | white on Cyan 3.8:1 (not for body text) |
| Signal Ice | #C2ECFF | Thread and rings; light mark on dark | Ice on Deep 14.97:1 |
| Glow | #5FCBF2 | Accent text on dark | Glow on Deep 10.12:1 |
| Ink | #0E1B25 | Text on light | Ink on Paper 16.62:1 |
| Paper | #F5FAFD | Light background | |
| Deep | #07131B | Dark background, Mix hero, code panels | Fog on Deep 16.36:1 |
| Fog | #E6F1F7 | Text on dark | |
Never use Blue text on Deep (2.53:1); use Glow. Severity colours (critical, high, medium, low, info) are separate and never used for the logo.
Contrast ratios computed with the WCAG 2.x formula.

## Wordmark
"Incident" Inter Bold 700 in Ink (light) or Fog (dark); "Sutra" Inter Regular 400 in Blue (light) or Glow (dark); tracking -0.6 at 34 px; all white for the white lockup. Text is converted to outlines in every SVG. One word, capital I and S. In text write "IncidentSutra AI", never "Incidentsutra" or "INCIDENTSUTRA".

## Files
svg/: logo-mark, -on-dark, -mono (currentColor), -white; logo-glyph-primary/-white/-black/-on-dark; logo-horizontal-light/-dark/-white; favicon; icon-maskable; social-card; github-social-preview.
png/: transparent marks 256/512/1024; on-dark and white 512/1024; glyphs 1024; lockups 600 and 1200 (light, dark, white); favicon 16/32/48/64; apple-touch-icon-180; icon-192; icon-512-maskable; ready backgrounds (white, paper, deep, blue); social card; GitHub preview.
jpeg/: no transparency: mark on white, paper, deep, blue (1024); lockups on matching backgrounds; social card; GitHub preview.
Root: favicon.ico (16/32/48), brand-tokens.css, brand-tokens.json, brand-kit.html (offline), brand-spec.md.

## Themes: Auto, Light, Dark, Mix
Auto follows the device. Light = Paper background, Ink text, Blue accents. Dark = Deep background, Fog text, Glow accents. **Mix** = dark header, summary and code panels (Deep) over a light Paper reading area. Light logo on Light and Mix content, dark logo on Dark and on the Mix header. Choice is remembered on the device. Tokens: brand-tokens.css.

## Usage rules
- Clear space: one quarter of the mark height on every side. Minimum: mark 16 px (favicon version below 24 px), horizontal logo 96 px wide.
- Allowed backgrounds: Paper, white, Ink, Deep, Blue (white version). Not on busy photos or on red or orange.
- Do not rotate, stretch, outline, add shadows, recolour, tick or fill the hypothesis rings, close the fork, remove the seam (except favicon), or put text inside the frame.
- Alt text: "IncidentSutra AI"; empty alt when the name is written next to it.

## Apply it (acceptance)
1. README header: `<picture>` with light and dark horizontal logos.
2. GitHub Pages: inline SVG header logo that follows the theme, favicon set, Open Graph card, /brand page with downloads, colours and rules, theme switch (Auto, Light, Dark, Mix), mobile-first. Replace current indigo/sky tokens (#4338ca / #0284c7) with brand tokens.
3. HTML reports: logo in the top bar, favicon as data URI, four themes, one-colour logo in print.
4. CLI: plain-text banner on --version (honours NO_COLOR).
5. npm page, GitHub social preview, GitHub Action branding.
6. shahvatsal.com/open-source/incidentsutra uses the same files.
7. Checks: crisp at 16, 32, 64, 256 px; right on light, dark and mix; colour-blind simulation; SVG valid, no external references, no scripts.

## Honest limits
Proposal until the owner approves. Pixel snapping only on the favicon grid (16/32/48/64). No manual kerning. No repo files changed. Forks should use their own name and logo.
