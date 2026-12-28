import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export const llm = new ChatGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY!,
  model: process.env.GOOGLE_MODEL!,
  temperature: 0.2,
  maxOutputTokens: 32768,
  maxRetries: 2,
});