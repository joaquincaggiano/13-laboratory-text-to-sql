import OpenAI from "openai";
import { MODEL } from "../config/config.ts";

// OPENAI_API_KEY and OPENAI_BASE_URL come from .env (the course gateway).
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

type ResponseFormat = OpenAI.Chat.ChatCompletionCreateParams["response_format"];

export async function llm(
  system: string,
  user: string,
  format?: ResponseFormat,
): Promise<string> {
  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: format,
  });
  return completion.choices[0].message.content?.trim() ?? "";
}
