# Nepthread Sportswear — Website Concept & Client Presentation

A premium e-commerce homepage concept and matching client deck for **Nepthread Sportswear**, a custom sportswear and jersey company at Kalanki Chowk, Kathmandu.

| Deliverable | Path |
|---|---|
| Website prototype (open offline) | [`website/index.html`](website/index.html) |
| Website as a ZIP | [`deliverables/nepthread-website-prototype.zip`](deliverables/nepthread-website-prototype.zip) |
| Editable presentation (12 slides) | [`presentation/Nepthread-Website-Concept.pptx`](presentation/Nepthread-Website-Concept.pptx) |
| Presentation PDF | [`presentation/Nepthread-Website-Concept.pdf`](presentation/Nepthread-Website-Concept.pdf) |
| Website screenshots (desktop, tablet, mobile) | [`screenshots/`](screenshots/) |
| Handoff note | [`HANDOFF.md`](HANDOFF.md) |

## Opening the prototype

Download the repo (or the ZIP) and double-click `website/index.html`. It needs no server and no internet connection: CSS, JavaScript, fonts and all visuals are local. Jersey visuals are generated as SVG in the browser.

## Repository layout

```
website/
  index.html                 Homepage concept
  assets/css/styles.css      Design system and responsive layout
  assets/js/jersey.js        Original SVG jersey renderer (concept visuals)
  assets/js/app.js           Interactions: filter, search, kit builder, enquiry list, forms
  assets/fonts/              Noto Sans variable fonts + OFL licence
presentation/
  Nepthread-Website-Concept.pptx / .pdf
  assets/                    Prototype screenshots and jersey renders used in the deck
  source/deck.html           HTML version of the deck used to produce the PDF
tools/
  build_deck.py              Generates the PPTX and deck HTML from one slide description
  render_deck.js             Renders deck.html to PDF with headless Chromium (+ overflow check)
  capture_screenshots.js     Captures prototype screenshots for the deck
  render_art.js              Renders jersey art and the contour background
screenshots/                 Full-page and hero captures at 1440, 820 and 390 px widths
```

To rebuild the deck: `python3 tools/build_deck.py`, then `node tools/render_deck.js` (requires Node Playwright and a Chromium binary in the `CH` environment variable). The capture scripts contain absolute paths from the build sandbox; adjust them if you run them elsewhere.
