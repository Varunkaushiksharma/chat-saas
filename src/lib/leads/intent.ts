// Spots a customer who wants a person or wants to buy, using a short list of phrases.
// No AI call: it is free, instant and predictable. Questions about price alone do NOT count,
// because customers ask those all day and the bot should simply answer them.

const PATTERNS: RegExp[] = [
  // wants a person
  /\b(talk|speak|chat|connect|get in touch)\b.{0,12}\b(to|with)\b.{0,12}\b(someone|somebody|anyone|a person|a human|human|agent|representative|executive|manager|owner|your team|the team|team)\b/,
  /\b(real|live) (person|human|agent)\b/,
  /\b(human|customer care|customer support|representative) (please|help|support)\b/,
  /\bcall ?back\b/,
  /\b(call|contact|phone|ring|message|whatsapp) me\b/,
  /\bcan (someone|somebody|anyone) (call|contact|reach|help|get back)\b/,
  /\b(arrange|schedule|request|book) a (call|callback|meeting|demo)\b/,
  /\bget back to me\b/,
  // wants to buy
  /\b(i|we) (want|need|would like|wanna|am looking|are looking|plan) (to )?(buy|purchase|order|book|get a quote)\b/,
  /\b(want|looking) to (buy|purchase|order)\b/,
  /\b(bulk|wholesale) (order|purchase|price|pricing|rate|quote|quantity)\b/,
  /\b(quote|quotation|estimate) (for|please)\b/,
  /\b(price|pricing|rate|rates|cost|quote)\b.{0,30}\b\d+ ?(units?|pcs|pieces?|nos|items?|boxes|sets?|kg|dozens?)\b/,
  /\b\d+ ?(units?|pcs|pieces?|nos|items?|boxes|sets?|kg|dozens?)\b.{0,30}\b(price|pricing|rate|rates|cost|quote)\b/,
  // Hindi / Hinglish
  /\b(baat|baatcheet) (karni|karna|karni hai|karna hai|karwa|kara)\b/,
  /\b(call|phone|contact) (karo|kijiye|kijiyega|kar do|karna|karen)\b/,
  /\bmujhe (call|phone|contact)\b/,
  /\bkisi se baat\b/,
  /\b(kharid|khareed)(na|ni|ne)?\b/,
  /\border (karna|karni|dena|dene)\b/,
];

// "How do I order?" is a question for the bot to answer, not a buyer asking for a person
const QUESTION_ONLY = /^(how|what|where|when|why|which|can i|do you|does|is it|are there)\b.*\?$/;

export function detectLeadIntent(message: string): boolean {
  const text = message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s?']/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text || text.length > 400) return false;
  const hit = PATTERNS.some((re) => re.test(text));
  if (!hit) return false;
  // An informational question stays with the bot, unless it clearly asks for a person to call or contact
  const asksForPerson = /\b(call|contact|callback|call back|talk|speak|someone|somebody|human|person|agent)\b/.test(text);
  if (QUESTION_ONLY.test(text) && !asksForPerson) return false;
  return true;
}
