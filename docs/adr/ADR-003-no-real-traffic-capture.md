# ADR-003 Do not capture real household traffic in the MVP

**Status:** Accepted, December 2026 (rejects the sponsor's request)

**Context:** The sponsor asked for live capture of real home traffic analysed by an AI service. What people say about monitoring will come from the interviews. Capturing traffic affects every household member and guest, who have not consented; it needs a router agent or hardware; it conflicts with data minimisation (UK GDPR); the brief says the marker must not need access or real personal data.

**Options:** Real capture · metadata-only capture with consent · simulated sample households

**Decision:** Simulated sample households only. The product principle "devices, not people" stays.

**Consequences:**
+ No personal data, safe to test with anyone, marker can complete the journey from a link.
− Cannot show real detection accuracy. Revisit only after a privacy impact assessment, with a metadata-only design and consenting households.
