# 20: Model call

**Status:** ready-for-agent

**Pull request:** PR F

**What to build:** Claude Haiku 5.5 with prompt caching, output checks, and refusal and error fallback. Needs Shubham's Anthropic key in Vercel.

**Blocked by:** Tickets 19.

- [ ] Injection attempts get the set line or the saved answer and are not logged
- [ ] Model errors, timeouts and refusals return the saved answer
- [ ] The key is read only from the environment
