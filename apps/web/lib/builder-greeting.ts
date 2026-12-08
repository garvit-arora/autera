export function isGreeting(value: string): boolean {
  const normalized = value.toLowerCase().replace(/[,.!?]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return false;

  const remaining = normalized
    .replace(/^(?:hi|hey|hello|hiya|yo|good morning|good afternoon|good evening)(?: (?:there|bro|brother|friend))?(?: |$)/, "")
    .replace(/^how (?:are you|are u|is it going)(?: (?:today|bro|brother|friend))?(?: |$)/, "")
    .replace(/^(?:i )?hope (?:you|u) are (?:well|good|fine|doing well|doing good|doing great)$/, "");
  return remaining === "";
}
