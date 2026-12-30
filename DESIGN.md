---
name: ZONE 53
description: A quiet black page where robots form out of dots and one yellow button asks you to apply
colors:
  bg-base: "#000000"
  surface-dialog: "#0A0A0A"
  text-primary: "#FFFFFF"
  text-lead: "rgba(255, 255, 255, 0.5)"
  text-secondary: "rgba(255, 255, 255, 0.72)"
  text-label: "rgba(255, 255, 255, 0.4)"
  border-subtle: "rgba(255, 255, 255, 0.1)"
  border-field: "rgba(255, 255, 255, 0.2)"
  accent: "#FFCC00"
  accent-tint: "rgba(255, 204, 0, 0.06)"
  accent-border: "rgba(255, 204, 0, 0.45)"
  accent-glow: "rgba(255, 204, 0, 0.28)"
  error: "#FF6B6B"
typography:
  title:
    fontFamily: '"HelveticaNeueCyr", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "clamp(1.5rem, 1.1rem + 1.6vw, 2.4rem)"
    fontWeight: 400
    lineHeight: 1.14
    letterSpacing: "-0.025em"
  dialog-title:
    fontFamily: '"HelveticaNeueCyr", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 300
  body:
    fontFamily: '"HelveticaNeueCyr", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  manifesto:
    fontFamily: '"HelveticaNeueCyr", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "13px"
    fontWeight: 400
    letterSpacing: "-0.005em"
  label:
    fontFamily: '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace'
    fontSize: "10px"
    fontWeight: 400
    letterSpacing: "0.2em"
rounded:
  none: "0px"
components:
  button-apply:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent}"
    padding: "0 38px"
    height: "48px"
    rounded: "{rounded.none}"
  button-apply-hover:
    backgroundColor: "{colors.accent}"
    textColor: "#000000"
  button-solid:
    backgroundColor: "{colors.accent}"
    textColor: "#000000"
    padding: "0 28px"
    height: "48px"
    rounded: "{rounded.none}"
  button-solid-hover:
    backgroundColor: "#FFFFFF"
    textColor: "#000000"
  button-line:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    padding: "0 24px"
    height: "48px"
    rounded: "{rounded.none}"
---

# Design System: ZONE 53

This describes the current one-page site. Its styles are in `frontend/app/app.css`, from the "ONE-PAGE (minimal)" section down, and in `frontend/app/components/ui/`. The hangar photo hero, chamfered cards, hazard ribbons and clearance dossier belong to earlier versions and are not part of this system.

## 1. Overview

A black screen, one sentence, one button. Behind them, robots form out of dots, drift past and dissolve. The page stays quiet so that the robots and the yellow button carry the attention.

Three ideas repeat throughout:

* **Dots**: robots, the logo and the Apply hover are all made of small points.
* **Diamonds**: the logo frame, the seats and the cursor share the same rotated square.
* **Yellow means 53**: yellow marks the logo, taken seats, actions and some of the robots.

## 2. Colors

* **Black (`#000000`)** is the page. The dialog is one step lighter (`#0A0A0A`) with a thin white border at 10% opacity.
* **White** is the text. Hierarchy comes from opacity, not from extra greys: full white for the statement, 72% for the manifesto, 50% for the title's lead-in and field labels.
* **Epikor yellow (`#FFCC00`)** is the only accent.
* **Red (`#FF6B6B`)** appears only in form errors.

The site is dark only.

## 3. Typography

* **Helvetica Neue** (`HelveticaNeueCyr`, weights 300, 400 and 700) sets the title, body text, form and Apply button. The title is modest in size, with tight tracking and balanced line breaks.
* **JetBrains Mono** sets small uppercase labels with wide tracking: the seats legend, "Our manifesto", field labels and the dialog buttons.
* **Druk** is not used for text on the current page. It appears only as lettering in the link preview image.

The title has two tones: "A closed circle of the world's" in grey, then "53 finest robotics visionaries." in white.

## 4. Layout

The page fills one screen (`100svh`) and does not scroll.

| Position | Content |
| :--- | :--- |
| Top centre | ZONE 53 wordmark |
| Centre | Dot logo, title, Apply button |
| Bottom left | Seats graph |
| Bottom centre | Manifesto (from 768px up; on smaller screens it sits under the button) |
| Bottom right | Contact link |

* A soft dark halo behind the centre keeps the copy readable.
* Mark new text and controls with `data-avoid`, so robots keep clear of them.
* The dialog slides up from the bottom edge on phones and is centred from 640px up, at most 576px wide.

## 5. Elevation & Depth

Depth comes from the dot field: robots grow as they approach and dissolve before they get too close. Interface elements stay flat.

* The dialog sits on a black backdrop at 80% opacity with a slight blur.
* Glow is reserved for yellow: the active Apply button and taken seats.
* There are no drop shadows.

## 6. Shapes

* Corners are square everywhere.
* Lines are 1px.
* The Apply button has corner ticks at the top left and bottom right.
* The file control uses a dashed border to read as a drop-in slot. It opens a file picker; drag and drop is not supported.

## 7. Components

### Idea space
Up to three robots at once, picked from seven designs, with about 40% drawn in yellow and the rest in white. Each gathers from scattered dots, turns slowly and may morph into another. The pointer pushes nearby dots; a click outside controls sends a shockwave. The pointer never moves the camera.

### Dot logo
The 53 diamond in yellow dots. It gathers on load, sways gently, and its dots shy away from the pointer.

### Apply button
Yellow text in a thin yellow frame on a faint yellow tint. On hover or keyboard focus, a grid of dots sweeps in from the side the pointer entered and settles into solid yellow with a black label. On leave, the dots shrink away toward the side the pointer left by.

### Seats graph
53 small diamonds in rows of 18. Taken seats are solid yellow with a glow; open seats are thin white outlines. The legend gives the same numbers in text.

### Application form
Fields have only a bottom line, which turns yellow on focus. Labels sit above in small mono capitals, and errors appear under the field in red. The main button is solid yellow and turns white on hover. After sending, a short thank-you message replaces the form.

### Cursor
With a mouse or trackpad, a small dot follows the pointer and a diamond outline trails behind. Over clickable elements the outline grows and brightens and the dot disappears. Over text fields the native cursor returns.

## 8. Motion

| Motion | Timing |
| :--- | :--- |
| Hero elements rise in | 1s, staggered by up to 240ms |
| Seats appear one by one | 0.5s each, 18ms apart, after 500ms |
| Dialog rises in | 0.35s |
| Robot gathers from dots | 0.85s |
| Robot morphs into another | 1.8s |
| Apply dots sweep across | about 0.4s |

* Entrances use `cubic-bezier(0.2, 0.7, 0.2, 1)`: quick to start, soft to land.
* With `prefers-reduced-motion`, entrances are skipped, the robots and logo hold still, pointer effects on the dots are off, and the Apply button fills without the sweep.

## 9. Accessibility

* Decorative canvases are hidden from screen readers. The seats graph has a text label.
* The dialog traps focus, closes on Escape and returns focus to where it was.
* Every control needs a visible focus style. Form fields use the yellow line instead of an outline.
* **Known gap**: text at 40% white or below has less than 4.5:1 contrast on black (about 3.7:1 at 40%, 2.5:1 at 30%). This affects the manifesto label, the seats legend, and the form hints and placeholders. Do not use these levels for new text that people need to read.

## 10. Do's and Don'ts

**Do**

* Keep the page to one statement and one main action.
* Build new visuals from dots, diamonds and thin lines.
* Use yellow for things that matter or can be acted on.
* Keep the numbers in the seats graph true.

**Don't**

* Add a second accent color, gradients or rounded pill shapes.
* Let animation cross the text or delay the Apply button.
* Bring back hangar photos, hazard stripes, stamps or "classified" wording.
* Use invented statistics, logos or testimonials.
