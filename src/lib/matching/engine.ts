import type { MatchResult, UnifiedItem } from "@/types";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "has", "was", "were",
  "are", "been", "lost", "found", "near", "around", "inside", "outside", "item",
  "my", "your", "their", "a", "an", "in", "on", "at", "of", "to", "by", "or", "is",
  "it", "very", "some", "little", "small", "large", "left", "missing", "campus",
]);

const COLOR_FAMILIES: Array<string[]> = [
  ["black", "charcoal", "ebony", "obsidian", "dark", "matte black", "space black"],
  ["white", "ivory", "cream", "pearl", "off-white", "offwhite", "snow"],
  ["silver", "gray", "grey", "space gray", "space grey", "metallic", "graphite", "titanium"],
  ["blue", "navy", "cobalt", "azure", "indigo", "sky", "pastel blue", "teal", "cyan"],
  ["purple", "lavender", "violet", "lilac", "plum", "magenta"],
  ["green", "mint", "olive", "emerald", "sage", "forest"],
  ["red", "maroon", "burgundy", "crimson", "scarlet", "ruby"],
  ["yellow", "gold", "champagne", "mustard", "amber"],
  ["orange", "peach", "coral", "rust", "tangerine"],
  ["brown", "tan", "beige", "khaki", "leather", "camel", "bronze"],
  ["pink", "rose", "blush", "salmon"],
  ["clear", "transparent", "translucent", "frosted"],
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function jaccardSimilarity(tokensA: string[], tokensB: string[]): { score: number; overlap: string[] } {
  if (tokensA.length === 0 || tokensB.length === 0) return { score: 0, overlap: [] };
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const overlap: string[] = [];
  for (const t of setA) {
    if (setB.has(t)) overlap.push(t);
  }
  const unionSize = new Set([...setA, ...setB]).size;
  return {
    score: unionSize === 0 ? 0 : overlap.length / unionSize,
    overlap,
  };
}

function getColorFamilyIndex(colorText: string): number {
  const normalized = colorText.toLowerCase();
  for (let i = 0; i < COLOR_FAMILIES.length; i++) {
    if (COLOR_FAMILIES[i].some((alias) => normalized.includes(alias))) {
      return i;
    }
  }
  return -1;
}

function scoreColor(a: string, b: string): { points: number; reason?: string } {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!normA || !normB) return { points: 0 };
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) {
    return { points: 14, reason: `Color matches (${a} / ${b})` };
  }
  const famA = getColorFamilyIndex(normA);
  const famB = getColorFamilyIndex(normB);
  if (famA !== -1 && famA === famB) {
    return { points: 10, reason: `Same color family (${a} & ${b})` };
  }
  return { points: 0 };
}

function scoreLocation(a: string, b: string): { points: number; reason?: string } {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!normA || !normB) return { points: 0 };
  if (normA === normB) {
    return { points: 15, reason: `Exact location match: ${a}` };
  }
  if (normA.includes(normB) || normB.includes(normA)) {
    return { points: 12, reason: `Overlapping location (${a} / ${b})` };
  }
  const tokensA = tokenize(normA);
  const tokensB = tokenize(normB);
  const { score, overlap } = jaccardSimilarity(tokensA, tokensB);
  if (overlap.length > 0) {
    const pts = Math.min(13, Math.round(6 + score * 9));
    return { points: pts, reason: `Nearby campus zone (${overlap.slice(0, 3).join(", ")})` };
  }
  return { points: 0 };
}

function scoreDateProximity(source: UnifiedItem, candidate: UnifiedItem): { points: number; reason?: string } {
  const lostDateStr = source.type === "lost" ? source.date : candidate.date;
  const foundDateStr = source.type === "found" ? source.date : candidate.date;
  const lostTime = new Date(lostDateStr).getTime();
  const foundTime = new Date(foundDateStr).getTime();
  if (Number.isNaN(lostTime) || Number.isNaN(foundTime)) return { points: 0 };

  const diffDays = Math.round((foundTime - lostTime) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) {
    return { points: 12, reason: "Reported on the exact same date" };
  }
  if (diffDays > 0 && diffDays <= 3) {
    return { points: 11, reason: `Found ${diffDays} day${diffDays === 1 ? "" : "s"} after it was lost` };
  }
  if (diffDays > 3 && diffDays <= 14) {
    return { points: 7, reason: `Found within ${diffDays} days of loss` };
  }
  if (diffDays > 14 && diffDays <= 30) {
    return { points: 3, reason: `Found within ${diffDays} days of loss` };
  }
  if (diffDays < 0 && diffDays >= -2) {
    return { points: 4, reason: "Dates are within 2 days (possible timezone/entry variance)" };
  }
  return { points: 0 };
}

export function computeRuleBasedMatch(source: UnifiedItem, candidate: UnifiedItem): MatchResult {
  const reasons: string[] = [];

  // 1. Category (22 pts)
  let categoryPoints = 0;
  if (source.category === candidate.category) {
    categoryPoints = 22;
    reasons.push(`Same category (${source.category})`);
  } else if (
    (source.category === "Other" || candidate.category === "Other")
  ) {
    categoryPoints = 5;
  }

  // 2. Item Name (22 pts)
  const nameA = source.item_name.toLowerCase().trim();
  const nameB = candidate.item_name.toLowerCase().trim();
  const nameTokensA = tokenize(nameA);
  const nameTokensB = tokenize(nameB);
  const nameJaccard = jaccardSimilarity(nameTokensA, nameTokensB);
  let namePoints = 0;
  if (nameA === nameB) {
    namePoints = 22;
    reasons.push(`Exact item name match ("${candidate.item_name}")`);
  } else if (nameA.includes(nameB) || nameB.includes(nameA)) {
    namePoints = 18;
    reasons.push(`Strong item name match ("${candidate.item_name}")`);
  } else if (nameJaccard.overlap.length > 0) {
    namePoints = Math.min(20, Math.round(8 + nameJaccard.score * 14));
    reasons.push(`Shared keywords in name: ${nameJaccard.overlap.slice(0, 3).join(", ")}`);
  }

  // 3. Description & extra notes (15 pts)
  const descTokensA = tokenize(`${source.item_name} ${source.description} ${source.extra_notes}`);
  const descTokensB = tokenize(`${candidate.item_name} ${candidate.description} ${candidate.extra_notes}`);
  const descJaccard = jaccardSimilarity(descTokensA, descTokensB);
  let descPoints = 0;
  if (descJaccard.overlap.length > 0) {
    descPoints = Math.min(15, Math.round(4 + descJaccard.score * 18));
    reasons.push(
      `Matching details (${descJaccard.overlap.slice(0, 4).join(", ")})`
    );
  }

  // 4. Color (14 pts)
  const colorRes = scoreColor(source.color, candidate.color);
  if (colorRes.reason) reasons.push(colorRes.reason);

  // 5. Location (15 pts)
  const locRes = scoreLocation(source.location, candidate.location);
  if (locRes.reason) reasons.push(locRes.reason);

  // 6. Date proximity (12 pts)
  const dateRes = scoreDateProximity(source, candidate);
  if (dateRes.reason) reasons.push(dateRes.reason);

  const totalScore = Math.min(
    99,
    Math.max(
      0,
      categoryPoints + namePoints + descPoints + colorRes.points + locRes.points + dateRes.points
    )
  );

  if (reasons.length === 0) {
    reasons.push("Low attribute overlap across name, category, and location");
  }

  return {
    candidate,
    score: totalScore,
    method: "Rule-Based Attribute Matching",
    reasons,
    breakdown: {
      category: categoryPoints,
      name: namePoints,
      description: descPoints,
      color: colorRes.points,
      location: locRes.points,
      date: dateRes.points,
    },
  };
}

interface LlmMatchAdjustment {
  id: string;
  semanticScore: number;
  reasons: string[];
}

async function enhanceWithOpenAI(
  source: UnifiedItem,
  topMatches: MatchResult[]
): Promise<{ method: "AI Semantic Matching (OpenAI)"; adjustments: Map<string, LlmMatchAdjustment> } | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || topMatches.length === 0) return null;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const promptPayload = {
    target_item: {
      type: source.type,
      item_name: source.item_name,
      category: source.category,
      description: source.description,
      color: source.color,
      location: source.location,
      date: source.date,
      has_image: Boolean(source.image_url),
    },
    candidates: topMatches.map((m) => ({
      id: m.candidate.id,
      type: m.candidate.type,
      item_name: m.candidate.item_name,
      category: m.candidate.category,
      description: m.candidate.description,
      color: m.candidate.color,
      location: m.candidate.location,
      date: m.candidate.date,
      has_image: Boolean(m.candidate.image_url),
      rule_score: m.score,
    })),
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are the Mirevanta AI Lost & Found matching engine. Evaluate semantic similarity between the target item and each candidate. Return strict JSON: { \"matches\": [{ \"id\": string, \"semanticScore\": number (0-100), \"reasons\": string[] (max 3 concise factual reasons) }] }. Never fabricate details not present in the input.",
          },
          {
            role: "user",
            content: JSON.stringify(promptPayload),
          },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as { matches?: LlmMatchAdjustment[] };
    const map = new Map<string, LlmMatchAdjustment>();
    for (const item of parsed.matches ?? []) {
      if (item.id && typeof item.semanticScore === "number") {
        map.set(item.id, item);
      }
    }
    return { method: "AI Semantic Matching (OpenAI)", adjustments: map };
  } catch {
    return null;
  }
}

async function enhanceWithGemini(
  source: UnifiedItem,
  topMatches: MatchResult[]
): Promise<{ method: "AI Semantic Matching (Gemini)"; adjustments: Map<string, LlmMatchAdjustment> } | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || topMatches.length === 0) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const prompt = `You are the Mirevanta AI Lost & Found matching engine. Compare the target item against each candidate and return strict JSON only: {"matches":[{"id":"...","semanticScore":0,"reasons":["..."]}]}. Use only factual attributes provided.\n${JSON.stringify({
    target_item: {
      type: source.type,
      item_name: source.item_name,
      category: source.category,
      description: source.description,
      color: source.color,
      location: source.location,
      date: source.date,
    },
    candidates: topMatches.map((m) => ({
      id: m.candidate.id,
      item_name: m.candidate.item_name,
      category: m.candidate.category,
      description: m.candidate.description,
      color: m.candidate.color,
      location: m.candidate.location,
      date: m.candidate.date,
      rule_score: m.score,
    })),
  })}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const parsed = JSON.parse(text) as { matches?: LlmMatchAdjustment[] };
    const map = new Map<string, LlmMatchAdjustment>();
    for (const item of parsed.matches ?? []) {
      if (item.id && typeof item.semanticScore === "number") {
        map.set(item.id, item);
      }
    }
    return { method: "AI Semantic Matching (Gemini)", adjustments: map };
  } catch {
    return null;
  }
}

export async function findSmartMatches(
  source: UnifiedItem,
  candidates: UnifiedItem[],
  options: { minScore?: number; limit?: number } = {}
): Promise<{
  matches: MatchResult[];
  engineUsed: MatchResult["method"];
}> {
  const minScore = options.minScore ?? 25;
  const limit = options.limit ?? 8;

  const eligible = candidates.filter(
    (c) =>
      c.id !== source.id &&
      c.type !== source.type &&
      c.status !== "recovered" &&
      c.status !== "closed"
  );

  const ruleRanked = eligible
    .map((candidate) => computeRuleBasedMatch(source, candidate))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(limit, 10));

  const aiResult =
    (await enhanceWithOpenAI(source, ruleRanked)) ??
    (await enhanceWithGemini(source, ruleRanked));

  if (!aiResult || aiResult.adjustments.size === 0) {
    return {
      matches: ruleRanked.filter((m) => m.score >= minScore).slice(0, limit),
      engineUsed: "Rule-Based Attribute Matching",
    };
  }

  const blended = ruleRanked
    .map((m) => {
      const ai = aiResult.adjustments.get(m.candidate.id);
      if (!ai) return m;
      const clampedAi = Math.max(0, Math.min(100, Math.round(ai.semanticScore)));
      const finalScore = Math.min(99, Math.round(m.score * 0.55 + clampedAi * 0.45));
      const combinedReasons = Array.from(
        new Set([...(ai.reasons ?? []), ...m.reasons])
      ).slice(0, 5);
      return {
        ...m,
        score: finalScore,
        method: aiResult.method,
        reasons: combinedReasons,
        breakdown: {
          ...m.breakdown,
          aiAdjustment: finalScore - m.score,
        },
      };
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    matches: blended,
    engineUsed: aiResult.method,
  };
}
