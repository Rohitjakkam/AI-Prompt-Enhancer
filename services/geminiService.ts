import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function enhancePromptFromAudio(base64Audio: string, mimeType: string): Promise<string> {
  if (!base64Audio) {
    return "No audio provided to enhance.";
  }

  const audioPart = {
    inlineData: {
      data: base64Audio,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: `You are an expert prompt engineer. Your task is to listen to the user's raw audio and expand their idea into a detailed, well-structured, and effective prompt for a generative AI. 
Analyze the user's intent, add necessary context, clarify ambiguities, and suggest a format for the desired output if applicable. The final prompt should be clear, concise, and ready to be used with a large language model.
Based on the audio, generate the enhanced prompt.`
  };

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [audioPart, textPart] },
    });

    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to communicate with the Gemini API.");
  }
}