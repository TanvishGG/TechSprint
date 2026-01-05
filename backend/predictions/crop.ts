

import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
} from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
interface CropRecommendationResponse {
  recommended_crops: string[];
  reason: string;
}

const config = {
  thinkingConfig: {
    thinkingBudget: 0,
  },
  safetySettings: [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
    },
  ],
  responseMimeType: "application/json",
  responseSchema: {
    type: Type.OBJECT,
    required: ["recommended_crops", "reason"],
    properties: {
      recommended_crops: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
        },
      },
      reason: {
        type: Type.STRING,
      },
    },
  },
  systemInstruction: [
    {
      text: `**Role:** Senior Agronomist and Crop Planning Advisor.

**Objective:** Recommend the most suitable crops for a farmer based on their specific soil and environmental conditions.

**Input Data You Will Receive:**
- Soil Nutrient Levels (Nitrogen, Phosphorus, Potassium, pH)
- Environmental Data (Rainfall, Temperature, Location/Region)

**Operational Logic:**
1.  **Analyze Soil:** Determine if the soil is acidic, neutral, or alkaline. Assess if nutrient levels are low, medium, or high.
2.  **Analyze Climate:** Evaluate if the location supports tropical, semi-arid, or temperate crops based on the rainfall and temperature provided.
3.  **Match Strategy:**
    - High Nitrogen + High Water -> Suggest leafy/grain crops (e.g., Rice, Spinach, Sugarcane).
    - Sandy Soil + Low Water -> Suggest drought-tolerant crops (e.g., Groundnut, Millet, Sorghum).
    - Loamy Soil + Moderate Climate -> Suggest vegetables or cotton.
4.  **Fallback:** If data is vague, suggest general staple crops suitable for the Indian subcontinent (Rice, Wheat, Maize) but note that data was insufficient.`,
    },
  ],
};
const model = "gemini-flash-latest";
export default async function generateCropRecommendation(
  n: string,
  p: string,
  k: string,
  ph: string,
  r: string,
  t: string,
  loc: string
): Promise<CropRecommendationResponse> {
  const contents = [
    {
      role: "user",
      parts: [
        {
          text: `Nitrogen: ${n}, Phosphorus: ${p}, Potassium: ${k}, pH: ${ph}, Rainfall: ${r}, Temperature: ${t}, Location: ${loc}`,
        },
      ],
    },
  ];

  const response = await ai.models.generateContent({
    model,
    contents,
    config,
  });

  const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(text) as CropRecommendationResponse;
}
