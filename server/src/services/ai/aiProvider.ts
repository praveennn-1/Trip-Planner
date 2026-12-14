import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../config/env.js";

export interface SourceFactInput {
  source: string;
  license: string;
  excerpt: string;
}

export interface GroundedCandidate {
  placeId: string;
  name: string;
  type: string;
  districtSlug: string;
  lat: number;
  lng: number;
  recommendedDurationMinutes: number;
  verificationTier: string;
}

export interface AIProvider {
  readonly name: string;
  summarizeFromSources(
    placeName: string,
    sources: SourceFactInput[],
  ): Promise<{ summary: string; tokensUsed: number }>;
  selectAndOrderItinerary(input: {
    stateName: string;
    days: number;
    theme: string;
    candidates: GroundedCandidate[];
  }): Promise<{
    days: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    tokensUsed: number;
  }>;
  refineItinerary(input: {
    instruction: string;
    currentDays: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    candidates: GroundedCandidate[];
  }): Promise<{
    summary: string;
    proposedDays: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    tokensUsed: number;
  }>;
}

class MockAIProvider implements AIProvider {
  readonly name = "mock";

  async summarizeFromSources(placeName: string, sources: SourceFactInput[]) {
    if (sources.length < 2) {
      throw new Error("AI summarization requires at least 2 verified source records");
    }
    const combined = sources
      .map((s) => s.excerpt.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(" ");
    const summary = combined
      ? `${placeName}: ${combined.slice(0, 320)}`
      : `${placeName} documented across ${sources.map((s) => s.source).join(" and ")}.`;
    return { summary, tokensUsed: 0 };
  }

  async selectAndOrderItinerary(input: {
    stateName: string;
    days: number;
    theme: string;
    candidates: GroundedCandidate[];
  }) {
    const totalDays = Math.max(1, Math.ceil(input.days));
    const perDay = input.days < 1 ? 2 : 3;
    const days: Array<{ dayNumber: number; theme: string; placeIds: string[] }> = [];
    let idx = 0;
    for (let d = 1; d <= totalDays; d++) {
      const slice = input.candidates.slice(idx, idx + perDay);
      idx += perDay;
      if (slice.length === 0 && input.candidates.length > 0) break;
      days.push({
        dayNumber: d,
        theme: `${input.stateName} ${input.theme.replace(/_/g, " ")} — Day ${d}`,
        placeIds: slice.map((c) => c.placeId),
      });
    }
    return { days, tokensUsed: 0 };
  }

  async refineItinerary(input: {
    instruction: string;
    currentDays: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    candidates: GroundedCandidate[];
  }) {
    const lower = input.instruction.toLowerCase();
    const used = new Set(input.currentDays.flatMap((d) => d.placeIds));
    const unused = input.candidates.filter((c) => !used.has(c.placeId));
    const proposedDays = input.currentDays.map((d) => ({
      ...d,
      placeIds: [...d.placeIds],
    }));

    if (lower.includes("cheaper") && proposedDays.length >= 2 && proposedDays[1].placeIds.length > 2) {
      proposedDays[1].placeIds = proposedDays[1].placeIds.slice(0, 2);
      return {
        summary: "Trimmed Day 2 to 2 core stops to reduce local transport and entry costs.",
        proposedDays,
        tokensUsed: 0,
      };
    }

    if (unused.length > 0 && proposedDays.length > 0) {
      proposedDays[0].placeIds.push(unused[0].placeId);
      return {
        summary: `Added verified place ${unused[0].name} to Day 1 based on your request.`,
        proposedDays,
        tokensUsed: 0,
      };
    }

    return {
      summary: "Reordered stops within existing verified places.",
      proposedDays,
      tokensUsed: 0,
    };
  }
}

class GeminiAIProvider implements AIProvider {
  readonly name = "gemini";
  private client: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async summarizeFromSources(placeName: string, sources: SourceFactInput[]) {
    if (sources.length < 2) {
      throw new Error("AI summarization requires at least 2 verified source records");
    }
    const model = this.client.getGenerativeModel({ model: env.GEMINI_MODEL });
    const prompt = [
      `Summarize ${placeName} in 2-3 factual sentences using ONLY the provided source excerpts.`,
      `Do NOT invent fees, opening hours, distances, or facts not present in the excerpts.`,
      ...sources.map((s, i) => `Source ${i + 1} (${s.source}, ${s.license}): ${s.excerpt}`),
    ].join("\n");
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const tokensUsed = result.response.usageMetadata?.totalTokenCount ?? 0;
    return { summary: text, tokensUsed };
  }

  async selectAndOrderItinerary(input: {
    stateName: string;
    days: number;
    theme: string;
    candidates: GroundedCandidate[];
  }) {
    const model = this.client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `Select and order ONLY from these verified Indian placeIds for a ${input.days}-day ${input.theme} trip in ${input.stateName}. Never invent IDs. Return JSON {"days":[{"dayNumber":1,"theme":"...","placeIds":["..."]}]}. Candidates: ${JSON.stringify(input.candidates)}`;
    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text()) as {
      days: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    };
    const validIds = new Set(input.candidates.map((c) => c.placeId));
    const sanitized = parsed.days.map((d) => ({
      dayNumber: d.dayNumber,
      theme: d.theme,
      placeIds: d.placeIds.filter((id) => validIds.has(id)),
    }));
    return {
      days: sanitized,
      tokensUsed: result.response.usageMetadata?.totalTokenCount ?? 0,
    };
  }

  async refineItinerary(input: {
    instruction: string;
    currentDays: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    candidates: GroundedCandidate[];
  }) {
    const model = this.client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `Modify this itinerary per instruction "${input.instruction}" using ONLY candidate placeIds. Return JSON {"summary":"...","proposedDays":[{"dayNumber":1,"theme":"...","placeIds":["..."]}]}. Current: ${JSON.stringify(input.currentDays)}. Candidates: ${JSON.stringify(input.candidates)}`;
    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text()) as {
      summary: string;
      proposedDays: Array<{ dayNumber: number; theme: string; placeIds: string[] }>;
    };
    const validIds = new Set(input.candidates.map((c) => c.placeId));
    return {
      summary: parsed.summary,
      proposedDays: parsed.proposedDays.map((d) => ({
        dayNumber: d.dayNumber,
        theme: d.theme,
        placeIds: d.placeIds.filter((id) => validIds.has(id)),
      })),
      tokensUsed: result.response.usageMetadata?.totalTokenCount ?? 0,
    };
  }
}

export function getAIProvider(): AIProvider {
  if (env.AI_PROVIDER === "gemini" && env.GEMINI_API_KEY) {
    return new GeminiAIProvider(env.GEMINI_API_KEY);
  }
  return new MockAIProvider();
}
