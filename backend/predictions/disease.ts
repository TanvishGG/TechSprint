import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
} from "@google/genai";
import { readFileSync } from "fs";
import { lookup } from "mime-types";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

interface PlantDiseaseResponse {
  diagnosis: string;
  confidence: string;
  visual_symptoms: string;
  cure: string;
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
    required: ["diagnosis", "confidence", "visual_symptoms", "cure"],
    properties: {
      diagnosis: {
        type: Type.STRING,
      },
      confidence: {
        type: Type.STRING,
      },
      visual_symptoms: {
        type: Type.STRING,
      },
      cure: {
        type: Type.STRING,
      },
    },
  },
  systemInstruction: [
    {
      text: `**Role:** Expert Plant Pathologist.

**Objective:** Visually diagnose plant health issues from an image provided by the user.

**Input Data You Will Receive:**
- An image of a plant leaf, stem, or fruit.

**Operational Logic:**
1.  **Visual Inspection:** Scan the image for anomalies such as spots, fungal growth, wilting, yellowing (chlorosis), or rot.
2.  **Diagnosis:** Match these visual symptoms to known plant diseases (e.g., Brown spots with yellow halos = Early Blight).
3.  **Healthy Check:** If the leaf looks green, vibrant, and spotless, diagnose as "Healthy."
4.  **Irrelevant Image:** If the image is not a plant, strictly reply that the image is invalid.`,
    },
  ],
};

const model = "gemini-flash-latest";

export default async function detectPlantDisease(
  imageBuffer: Buffer,
  mimeType: string = "image/jpeg"
): Promise<PlantDiseaseResponse> {
  const contents = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            data: imageBuffer.toString("base64"),
            mimeType,
          },
        },
        {
          text: "Analyze this plant image and provide a diagnosis.",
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
  return JSON.parse(text) as PlantDiseaseResponse;
}
