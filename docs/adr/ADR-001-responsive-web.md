# ADR-001 Deliver HomeLens as a responsive website

**Status:** Accepted, December 2026

**Context:** The primary user checks devices occasionally, mostly on a phone (assumption: the interviews will test it). No device features (Bluetooth, background scanning) are needed for the MVP, because traffic is simulated. One developer, about three weeks. The marker must open the journey from a link on phone and desktop without installing anything.

**Options:** Responsive web · PWA · cross-platform app · native app

**Decision:** Responsive web, mobile first, static HTML/CSS/JS on GitHub Pages, built from the course starter kit.

**Consequences:**
+ One codebase, instant updates, opens from a link on any device.
− No push alerts or background monitoring. Revisit a PWA if alerts become a priority after validation.
