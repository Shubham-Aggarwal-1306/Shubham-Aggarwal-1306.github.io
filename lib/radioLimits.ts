// The radio AI's model and limits, on their own so the radio's page can quote
// them without importing the facts block (which imports the page's Markdown).

export const MODEL = "claude-haiku-5-5";

export const LIMITS = {
  /** Questions a visitor may send in a minute, and in a day. */
  perMinute: 5,
  perDay: 30,
  /** Fresh answers the whole site may get from the model in a day. */
  sitePerDay: 200,
  /** How long an answer stays in the log. */
  logSeconds: 30 * 24 * 60 * 60,
  /** Question length, after control characters are stripped. */
  minChars: 2,
  maxChars: 200,
  /** Longest answer the route lets through. */
  maxAnswer: 900,
  maxTokens: 300,
  timeoutMs: 8000,
} as const;

/** The one line for anything that isn't about his work. */
export const SET_LINE = "I only answer questions about Shubham's work, from this page.";
