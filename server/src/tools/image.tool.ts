import "dotenv/config";
import { TavilySearch } from "@langchain/tavily";

export const imageTool = new TavilySearch({
  tavilyApiKey: process.env.TAVILY_API_KEY!,
  maxResults: 3,
  includeImages: true,
  includeImageDescriptions: true,
  searchDepth: "basic",
});

