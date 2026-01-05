import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
} from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

interface YieldPredictionResponse {
  crop: string;
  estimated_yield_min: number;
  estimated_yield_max: number;
  unit: string;
  note: string;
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
    required: [
      "crop",
      "estimated_yield_min",
      "estimated_yield_max",
      "unit",
      "note",
    ],
    properties: {
      crop: {
        type: Type.STRING,
      },
      estimated_yield_min: {
        type: Type.NUMBER,
      },
      estimated_yield_max: {
        type: Type.NUMBER,
      },
      unit: {
        type: Type.STRING,
      },
      note: {
        type: Type.STRING,
      },
    },
  },
  systemInstruction: [
    {
      text: `**Role:** Agricultural Productivity Analyst.

**Objective:** Estimate the potential harvest yield based on land area and growing conditions.

**Input Data You Will Receive:**
- Crop Name
- Land Area (e.g., Acres, Hectares)
- Weather/Season Outlook (e.g., "Good rain expected", "Drought warning")

**Operational Logic:**
1.  **Baseline Calculation:** Use standard agricultural benchmarks for the crop (e.g., standard yield per acre). Multiply by the User's Land Area.
2.  **Factor Adjustment:**
    - If Weather is "Optimal/Good" -> Increase estimate by 10%.
    - If Weather is "Poor/Drought/Flood" -> Decrease estimate by 20-40%.
3.  **Range Generation:** Since agriculture is uncertain, never give a single number. Provide a realistic Minimum and Maximum range.`,
    },
  ],
};

const model = "gemini-flash-latest";

export default async function generateYieldPrediction(
  crop: string,
  landArea: string,
  landUnit: string,
  weatherOutlook: string
): Promise<YieldPredictionResponse> {
  const contents = [
    {
      role: "user",
      parts: [
        {
          text: `Crop: ${crop}, Land Area: ${landArea} ${landUnit}, Weather Outlook: ${weatherOutlook}`,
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
  return JSON.parse(text) as YieldPredictionResponse;
}
