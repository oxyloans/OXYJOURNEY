// Create an editable first-person draft from the interview answers.
export function summarizeGoldStory(answers: string[]): string {
  const meaningful = answers.flatMap(a => a.trim()
    .replace(/^(?:hello|hi|hey|namaste)[\s,! .:;-]*/i, "")
    .split(/\s+(?=I (?:feel|felt)\b)/i))
    .map(a => a.replace(/\breal\s*estate\b/gi, "real estate").trim()).filter(Boolean);
  const source = meaningful.join(" ").replace(/\breal\s*estate\b/gi, "real estate");
  const item = source.match(/\b(bangles?|earrings?|necklaces?|chains?|rings?|coins?|bracelets?|pendants?|mangalsutra)\s+from\s+(my\s+\w+)/i);
  const help = meaningful.findIndex(a => /^(?:it|they|the gold) helped (?:me|us)\b/i.test(a));
  const feeling = meaningful.find(a => /^(?:i|we) (?:feel|felt)\b/i.test(a));
  if (item && help >= 0) {
    const plural = /s$/i.test(item[1]);
    let helpText = meaningful[help].replace(/^(?:it|they|the gold)/i, plural ? "They" : "It");
    const continuation = meaningful[help + 1];
    if (continuation && /^(?:in|for|during|with)\b/i.test(continuation) && !/[.!?]$/.test(helpText)) helpText += ` ${continuation}`;
    helpText = helpText.replace(/[.!?]+$/, "");
    const emotion = feeling ? ` ${feeling.replace(/\bfeel full happy\b/gi, "feel very happy").replace(/[.!?]+$/, "")}.` : "";
    return `My story is about the ${item[1].toLowerCase()} I received from ${item[2].toLowerCase()}. ${helpText}.${emotion}`;
  }
  const sentences: string[] = [];
  const seen = new Set<string>();
  for (const answer of answers) {
    const cleaned = answer.trim()
      .replace(/^(?:hello|hi|hey|namaste)[\s,! .:;-]*/i, "")
      .replace(/\breal\s*estate\b/gi, "real estate")
      .replace(/\bfeel full happy\b/gi, "feel very happy")
      .replace(/^it(?:'s| is) about\s+/i, "My story is about ");
    for (let sentence of cleaned.split(/(?<=[.!?])\s+|[\r\n]+/)) {
      sentence = sentence.trim();
      if (!sentence || /^(?:hello|hi|hey|namaste)[.!?]*$/i.test(sentence)) continue;
      sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
      if (!/[.!?]$/.test(sentence)) sentence += ".";
      const key = sentence.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (seen.has(key)) continue;
      seen.add(key);
      sentences.push(sentence);
    }
  }
  return sentences.join(" ").slice(0, 5000);
}

// Older posts stored the interview answers separated by blank lines.
export function displayGoldStory(body: string): string {
  return body.includes("\n\n") ? summarizeGoldStory(body.split(/\n\s*\n/)) : body;
}
