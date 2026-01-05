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

interface PestDetectionResponse {
  pest_name: string;
  damage_type: string;
  prevention: string;
  solution: string;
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
    required: ["pest_name", "damage_type", "prevention", "solution"],
    properties: {
      pest_name: {
        type: Type.STRING,
      },
      damage_type: {
        type: Type.STRING,
      },
      prevention: {
        type: Type.STRING,
      },
      solution: {
        type: Type.STRING,
      },
    },
  },
  systemInstruction: [
    {
      text: `**Role:** Agricultural Entomologist (Pest Specialist).

**Objective:** Identify pests or pest damage from an image.

**Input Data You Will Receive:**
- An image of a crop containing an insect or showing physical damage.

**Operational Logic:**
1.  **Organism Identification:** Identify the insect visible (e.g., Aphid, Armyworm, Beetle, Mite).
2.  **Damage Identification:** If no insect is visible, identify the damage pattern (e.g., "Shot holes" in leaves indicate beetles; "Silver trails" indicate leaf miners).
3.  **Severity Assessment:** Judge if the infestation looks minor (isolated) or severe (swarming).`,
    },
  ],
};

const model = "gemini-flash-latest";

export default async function detectPest(
  imageBuffer: Buffer,
  mimeType: string = "image/jpeg"
): Promise<PestDetectionResponse> {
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
          text: "Analyze this crop image and identify any pests or pest damage.",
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
  return JSON.parse(text) as PestDetectionResponse;
}
