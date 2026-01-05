import 'dotenv/config';
console.log('CWD:', process.cwd());
console.log('GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? 'Found' : 'Not Found');
import {FunctionTool, LlmAgent} from '@google/adk';
import {z} from 'zod';
import * as fs from 'fs';
import * as path from 'path';
import { lookup } from 'mime-types';
import { GoogleGenAI, HarmBlockThreshold, HarmCategory, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

const API_URL = process.env.API_URL || 'http://localhost:8080';

let schemesData: any[] = [];
try {
  const schemesPath = path.join(__dirname, 'shemes.json');
  if (fs.existsSync(schemesPath)) {
    schemesData = JSON.parse(fs.readFileSync(schemesPath, 'utf-8'));
  } else {
    console.warn('shemes.json not found at', schemesPath);
  }
} catch (error) {
  console.error('Error loading shemes.json:', error);
}

const searchGovtSchemes = new FunctionTool({
  name: 'search_govt_schemes',
  description: 'Search for government schemes for farmers based on a query.',
  parameters: z.object({
    query: z.string().describe("The search query for the scheme (e.g., 'loan', 'insurance')."),
  }),
  execute: ({query}) => {
    const lowerQuery = query.toLowerCase();
    const results = schemesData.filter((scheme: any) =>
      (scheme.name && scheme.name.toLowerCase().includes(lowerQuery)) ||
      (scheme.objectives && Array.isArray(scheme.objectives) && scheme.objectives.some((obj: string) => obj.toLowerCase().includes(lowerQuery)))
    );
    return {status: 'success', report: JSON.stringify(results.slice(0, 3))};
  },
});

const getNewTechnologies = new FunctionTool({
  name: 'get_new_technologies',
  description: 'Get information about new and emerging technologies in agriculture, including DIY solutions.',
  parameters: z.object({
    category: z.string().optional().describe("Specific category of technology (e.g., 'automation', 'sensors', 'diy')."),
  }),
  execute: async ({category}) => {
    const model = "gemini-2.0-flash-exp";
    const prompt = `List and describe new and emerging technologies in agriculture${category ? ` specifically related to ${category}` : ''}. Include DIY solutions if applicable. Provide the output as a JSON list of objects with 'name' and 'description' fields.`;
    try {
      const result = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json"
        }
      });
      return {status: 'success', report: result.candidates?.[0]?.content?.parts?.[0]?.text || "[]"};
    } catch (error) {
      console.error("Error generating technologies:", error);
      return {status: 'error', report: "Failed to generate technologies."};
    }
  },
});

const analyzeFarmRoutine = new FunctionTool({
  name: 'analyze_farm_routine',
  description: 'Analyze farm routines and suggest next steps.',
  parameters: z.object({
    routine_description: z.string().describe("Description of the current farm routine and history."),
  }),
  execute: async ({routine_description}) => {
    const model = "gemini-2.0-flash-exp";
    const result = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: `Analyze this farm routine and suggest next steps and recommended actions: ${routine_description}` }] }],
    });
    return {status: 'success', report: result.candidates?.[0]?.content?.parts?.[0]?.text || "No analysis generated."};
  },
});

const predictDisease = new FunctionTool({
  name: 'predict_disease',
  description: 'Predict plant disease from an image.',
  parameters: z.object({
    image_path: z.string().describe("Path to the image file."),
  }),
  execute: async ({image_path}) => {
    try {
      const imageBuffer = fs.readFileSync(image_path);
      const mimeType = lookup(image_path) || "image/jpeg";
      const model = "gemini-2.0-flash-exp";
      const result = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { data: imageBuffer.toString("base64"), mimeType } },
              { text: "Analyze this plant image and provide a diagnosis. Return JSON with diagnosis, confidence, visual_symptoms, and cure." }
            ]
          }
        ],
        config: { responseMimeType: "application/json" }
      });
      return {status: 'success', report: result.candidates?.[0]?.content?.parts?.[0]?.text || "{}"};
    } catch (e: any) {
      return {status: 'error', report: e.message};
    }
  },
});

const detectPest = new FunctionTool({
  name: 'detect_pest',
  description: 'Detect pest from an image.',
  parameters: z.object({
    image_path: z.string().describe("Path to the image file."),
  }),
  execute: async ({image_path}) => {
    try {
      const imageBuffer = fs.readFileSync(image_path);
      const mimeType = lookup(image_path) || "image/jpeg";
      const model = "gemini-2.0-flash-exp";
      const result = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { data: imageBuffer.toString("base64"), mimeType } },
              { text: "Identify the pest in this image. Return JSON with pest_name, damage_type, prevention, and solution." }
            ]
          }
        ],
        config: { responseMimeType: "application/json" }
      });
      return {status: 'success', report: result.candidates?.[0]?.content?.parts?.[0]?.text || "{}"};
    } catch (e: any) {
      return {status: 'error', report: e.message};
    }
  },
});

const recommendCrop = new FunctionTool({
  name: 'recommend_crop',
  description: 'Recommend crops based on soil and environmental data.',
  parameters: z.object({
    n: z.string(), p: z.string(), k: z.string(), ph: z.string(),
    rainfall: z.string(), temperature: z.string(), location: z.string()
  }),
  execute: async (params) => {
    try {
      const query = new URLSearchParams({
        n: params.n,
        p: params.p,
        k: params.k,
        ph: params.ph,
        r: params.rainfall,
        t: params.temperature,
        loc: params.location
      }).toString();
      const response = await fetch(`${API_URL}/predictions/crop-recommendation?${query}`);
      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }
      const data = await response.text();
      return {status: 'success', report: data};
    } catch (error: any) {
      console.error("Error calling backend:", error);
      return {status: 'error', report: "Failed to get crop recommendation from backend."};
    }
  },
});

const recommendFertilizer = new FunctionTool({
  name: 'recommend_fertilizer',
  description: 'Recommend fertilizer based on soil data and target crop.',
  parameters: z.object({
    n: z.string(), p: z.string(), k: z.string(), crop: z.string()
  }),
  execute: async (params) => {
    try {
      const query = new URLSearchParams({
        n: params.n,
        p: params.p,
        k: params.k,
        crop: params.crop
      }).toString();
      const response = await fetch(`${API_URL}/predictions/fertilizer-recommendation?${query}`);
      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }
      const data = await response.text();
      return {status: 'success', report: data};
    } catch (error: any) {
      console.error("Error calling backend:", error);
      return {status: 'error', report: "Failed to get fertilizer recommendation from backend."};
    }
  },
});

const predictYield = new FunctionTool({
  name: 'predict_yield',
  description: 'Predict crop yield based on land and weather.',
  parameters: z.object({
    crop: z.string(), landArea: z.string(), landUnit: z.string(), weatherOutlook: z.string()
  }),
  execute: async (params) => {
    try {
      const query = new URLSearchParams({
        crop: params.crop,
        landArea: params.landArea,
        landUnit: params.landUnit,
        weatherOutlook: params.weatherOutlook
      }).toString();
      const response = await fetch(`${API_URL}/predictions/yield-prediction?${query}`);
      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }
      const data = await response.text();
      return {status: 'success', report: data};
    } catch (error: any) {
      console.error("Error calling backend:", error);
      return {status: 'error', report: "Failed to get yield prediction from backend."};
    }
  },
});

export const rootAgent = new LlmAgent({
  name: 'agricultural_assistant',
  model: 'gemini-2.5-flash-lite',
  description: 'An assistant for farmers providing info on schemes, technologies, farm care, and predictions.',
  instruction: `You are a helpful agricultural assistant.
                You can help farmers with:
                1. Finding government schemes using 'search_govt_schemes'.
                2. Learning about new technologies using 'get_new_technologies'.
                3. Analyzing farm routines using 'analyze_farm_routine'.
                4. Predicting plant diseases from images using 'predict_disease'.
                5. Detecting pests from images using 'detect_pest'.
                6. Recommending crops using 'recommend_crop'.
                7. Recommending fertilizers using 'recommend_fertilizer'.
                8. Predicting crop yield using 'predict_yield'.

                Always be polite and provide clear, concise information.`,
  tools: [searchGovtSchemes, getNewTechnologies, analyzeFarmRoutine, predictDisease, detectPest, recommendCrop, recommendFertilizer, predictYield],
});
