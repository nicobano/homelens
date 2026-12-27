# ADR-002 Use pre-written explanations to simulate the AI

**Status:** Accepted, December 2026

**Context:** The value we want to test is whether a plain-language explanation helps people understand and fix a risky device (U, the main uncertainty). A live AI model would need an API key, which cannot be hidden in a static site, would cost money per call, and could give wrong security advice (hallucination). The brief asks us to state what is simulated.

**Options:** Live AI API · AI behind a small backend · pre-written explanations, with fix steps that follow NCSC guidance (Wizard-of-Oz style)

**Decision:** Pre-written explanations stored in `data.js`, labelled in the interface as "Simulated AI: written in advance for this sample".

**Consequences:**
+ Safe, consistent, testable advice; no keys or cost; the comprehension question can be tested now.
− Does not prove a real model would explain equally well. Next step: compare real model output against these explanations before any live use.
