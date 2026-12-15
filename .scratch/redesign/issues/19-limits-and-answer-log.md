# 19: Limits and answer log

**Status:** ready-for-agent

**Pull request:** PR F

**What to build:** Per-visitor and site limits and the answer log on Upstash. Needs Shubham's Upstash database.

**Blocked by:** Tickets 18.

- [ ] 5 a minute and 30 a day per visitor, 200 fresh answers a day site-wide
- [ ] Visitor IPs are hashed
- [ ] A log hit returns at once and never calls the model
- [ ] Questions are kept only in the log, never with who asked
