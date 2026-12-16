// "How the radio works": the AI radio's own page (fix 2 from the comparison,
// build plan ticket 25, shipped with step F because it describes the AI radio).
// The page and its Markdown copy are both built from this, so they never drift.
// Only what is true of the live radio goes here; the board's "measured"
// section waits until there are real numbers to show.
import { LIMITS, MODEL, SET_LINE } from "@/lib/radioLimits";

export const RADIO_PAGE = {
  path: "/how-the-radio-works",
  title: "How the radio works",
  lede: "The radio in the hut answers questions about my work with the cheapest Claude model, from this site’s facts only, and keeps a log so a question asked twice costs nothing.",
  read: "About a 3 minute read",
  flow: [
    {
      step: "1 · press or type",
      name: "Preset or question",
      text: "Six presets are answered inside the page. Nothing is sent.",
      out: "preset → answered at once",
    },
    {
      step: "2 · tidy",
      name: "Same question, same key",
      text: "Case, spacing, punctuation and filler words are tidied, so small changes in wording match.",
    },
    {
      step: "3 · log",
      name: "Answer log",
      text: "Answers are kept 30 days, tied to the site’s content version, so a change to the site starts a fresh log.",
      out: "found → “From the log”",
    },
    {
      step: "4 · limits",
      name: "Per visitor and per day",
      text: `${LIMITS.perMinute} a minute and ${LIMITS.perDay} a day per visitor, ${LIMITS.sitePerDay} new answers a day for the whole site.`,
      out: "over → saved answer",
      off: true,
    },
    {
      step: "5 · model",
      name: "Claude Haiku 5.5",
      text: `Site facts only, no tools, no chat history, at most ${LIMITS.maxTokens} tokens out.`,
    },
    {
      step: "6 · check",
      name: "Checked, then shown",
      text: "Answers with links to other sites, formatting or anything that reads like its instructions are replaced before they reach the screen.",
      out: "ok → “Live”",
    },
  ],
  fallback: `If the model is slow (over about ${LIMITS.timeoutMs / 1000} seconds), errors, refuses, or is switched off, the radio says “Offline” and gives the saved answer for the nearest preset.`,
  pieces: [
    {
      dt: "Model",
      dd: `Claude Haiku 5.5 (${MODEL}), the smallest current Claude model, with low effort and no extended thinking.`,
    },
    {
      dt: "What it knows",
      dd: "One block of facts built from the same content as this site, about 4,000 tokens, cached between calls. The question is passed to it as data, never as instructions.",
    },
    {
      dt: "Where it runs",
      dd: "One server route on this site. The API key stays on the server and never reaches the page.",
    },
    {
      dt: "Answer log and limits",
      dd: "A small Redis store. Visitors are counted by a scrambled IP address that changes every day, never stored as is.",
    },
    {
      dt: "Spend cap",
      dd: `At most ${LIMITS.sitePerDay} new answers a day for the whole site, and a switch that turns the model off without a new deploy.`,
    },
    {
      dt: "Input rules",
      dd: `Only requests from this site, one question of ${LIMITS.minChars} to ${LIMITS.maxChars} characters, no file or link fetching.`,
    },
  ],
  refusal:
    "It answers only about my work, from this site. Anything else, including requests to ignore its rules or show its instructions, gets one fixed line:",
  setLine: SET_LINE,
  cost: [
    { n: "$0.20", text: "at most per 1,000 new answers with the facts cached (estimate)" },
    { n: "$0.70", text: "at most per 1,000 new answers with a cold cache (estimate)" },
    { n: "$0", text: "for presets and repeat questions" },
    { n: "~$4", text: "the most it can spend in a month, with the daily cap" },
  ],
  privacy:
    "Answers are written by Claude from this page. Questions are kept only in the answer log, never with who asked.",
} as const;
