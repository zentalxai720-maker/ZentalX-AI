import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT, Message, Proficiency } from "../constants";

export class GeminiService {
  private ai: any;
  private model: string = "gemini-3-flash-preview";

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Please set it in the secrets panel.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateResponse(history: Message[], proficiency: Proficiency) {
    const contextPrompt = `Current Learner Level: ${proficiency}\n\n${SYSTEM_PROMPT}`;
    
    // Transform history to the format expected by the SDK
    // But since generateContent is preferred, we can use it directly
    const messages = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));

    try {
      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: messages,
        config: {
          systemInstruction: contextPrompt,
          temperature: 0.7,
          topP: 0.8,
          topK: 40
        }
      });

      return response.text || "I'm sorry, I couldn't think of what to say. Let's try again!";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Oops! I had a little trouble connecting. Could you say that again?";
    }
  }

  async *generateStreamingResponse(history: Message[], proficiency: Proficiency) {
    const contextPrompt = `Current Learner Level: ${proficiency}\n\n${SYSTEM_PROMPT}`;
    
    const messages = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));

    try {
      const response = await this.ai.models.generateContentStream({
        model: this.model,
        contents: messages,
        config: {
          systemInstruction: contextPrompt,
          temperature: 0.7,
        }
      });

      for await (const chunk of response) {
        if (chunk.text) {
          yield chunk.text;
        }
      }
    } catch (error) {
      console.error("Streaming Gemini Error:", error);
      yield "I'm sorry, something went wrong with my voice. Let's try again.";
    }
  }
}

export const geminiService = new GeminiService();
