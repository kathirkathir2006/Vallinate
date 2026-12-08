import OpenAI from "openai";
import { env } from "@/lib/env";

export const chatModel = "gpt-4o-mini" as const;

const embeddingModel = "text-embedding-3-small";

let cached: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  const apiKey = env.openaiApiKey();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  if (!cached) {
    cached = new OpenAI({ apiKey });
  }
  return cached;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const openai = getOpenAI();
  const response = await openai.embeddings.create({
    model: embeddingModel,
    input: texts,
  });
  return response.data
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((row) => row.embedding);
}