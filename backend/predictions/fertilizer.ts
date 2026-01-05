import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
} from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

interface FertilizerRecommendationResponse {
  soil_status_summary: string;
  recommended_fertilizers: string[];
  application_tip: string;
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
    required: ["soil_status_summary", "recommended_fertilizers", "application_tip"],
    properties: {
      soil_status_summary: {
        type: Type.STRING,
      },
      recommended_fertilizers: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
        },
      },
      application_tip: {
        type: Type.STRING,
      },
    },
  },
  systemInstruction: [
    {
      text: `**Role:** Soil Nutrient Management Specialist.

**Objective:** Calculate the fertilizer requirements to balance soil nutrients for a specific crop.

**Input Data You Will Receive:**
- Soil Test Values (N, P, K)
- Target Crop

**Operational Logic:**
1.  **Ideal Profiling:** Retrieve general knowledge regarding the N-P-K requirement of the Target Crop.
2.  **Gap Analysis:**
    - If Soil N is low -> Recommend Nitrogen-rich fertilizers (Urea).
    - If Soil P is low -> Recommend Phosphorus-rich fertilizers (DAP/SSP).
    - If Soil K is low -> Recommend Potash (MOP).
3.  **Dosage Advice:** Provide advice on how to apply (e.g., "Split application" is always better than dumping it all at once).`,
    },
  ],
};

const model = "gemini-flash-latest";

export default async function generateFertilizerRecommendation(
  n: string,
  p: string,
  k: string,
  crop: string
): Promise<FertilizerRecommendationResponse> {
  const contents = [
    {
      role: "user",
      parts: [
        {
          text: `Soil Nitrogen: ${n}, Soil Phosphorus: ${p}, Soil Potassium: ${k}, Target Crop: ${crop}`,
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
  return JSON.parse(text) as FertilizerRecommendationResponse;
}
