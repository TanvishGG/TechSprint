import { Hono } from "hono";
import { db } from "../firebase.js";
import { optionalAuthMiddleware } from "../middleware.js";
import type { DecodedIdToken } from 'firebase-admin/auth'
import generateCropRecommendation from "../../predictions/crop.js";
import generateYieldPrediction from "../../predictions/yield.js";
import detectPlantDisease from "../../predictions/disease.js";
import detectPest from "../../predictions/pest.js";
import generateFertilizerRecommendation from "../../predictions/fertilizer.js";

type Variables = {
  user: DecodedIdToken | undefined
}

const predictionsRouter = new Hono<{ Variables: Variables }>();

predictionsRouter.use('*', optionalAuthMiddleware);

function sanitizeInput(obj: any) {
    if (!obj || typeof obj !== 'object') return obj;
    const out: any = {};
    for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (val !== undefined) out[key] = val;
    }
    return out;
}

async function logUserHistory(userId: string, type: string, input: any, result: any) {
    try {
        const sanitizedInput = sanitizeInput(input);
        await db.collection('users').doc(userId).collection('history').add({
            type,
            input: sanitizedInput,
            result,
            timestamp: new Date().toISOString(),
            source: 'prediction'
        });
    } catch (e) {
        console.error(`Failed to log user history for ${userId}:`, e);
    }
}

predictionsRouter.get("/crop-recommendation", async (c) => {
    const { n, p, k, ph, r, t, loc } = c.req.query();
    if (!n || !p || !k || !ph || !r || !t || !loc) {
        return c.json({ error: "Missing required query parameters: n, p, k, ph, r, t, loc" }, 400);
    }
    try {
        const recommendation = await generateCropRecommendation(
            n as string,
            p as string,
            k as string,
            ph as string,
            r as string,
            t as string,
            loc as string
        );

        const user = c.get('user');
        if (user) {
            await logUserHistory(user.uid, 'crop-recommendation', { n, p, k, ph, r, t, loc }, recommendation);
        }

        return c.json(recommendation);
    } catch (error) {
        console.error("Error generating crop recommendation:", error);
        return c.json({ error: "Failed to generate crop recommendation" }, 500);
    }
});

predictionsRouter.get("/yield-prediction", async (c) => {
    const { crop, landArea, landUnit, weatherOutlook } = c.req.query();
    if (!crop || !landArea || !landUnit || !weatherOutlook) {
        return c.json({ error: "Missing required query parameters: crop, landArea, landUnit, weatherOutlook" }, 400);
    }
    try {
        const prediction = await generateYieldPrediction(
            crop as string,
            landArea as string,
            landUnit as string,
            weatherOutlook as string
        );

        const user = c.get('user');
        if (user) {
            await logUserHistory(user.uid, 'yield-prediction', { crop, landArea, landUnit, weatherOutlook }, prediction);
        }

        return c.json(prediction);
    } catch (error) {
        console.error("Error generating yield prediction:", error);
        return c.json({ error: "Failed to generate yield prediction" }, 500);
    }
});

predictionsRouter.post("/disease-detection", async (c) => {
    try {
        const body = await c.req.parseBody();
        const imageFile = body['image'];
        const lat = body['lat'];
        const long = body['long'];

        if (!imageFile || typeof imageFile === 'string') {
            return c.json({ error: "Image file is required" }, 400);
        }

        const buffer = await imageFile.arrayBuffer();
        const imageBuffer = Buffer.from(buffer);
        const mimeType = imageFile.type || "image/jpeg";

        const detection = await detectPlantDisease(imageBuffer, mimeType);

        try {

            await db.collection('prediction_logs').add({
                type: 'disease',
                result: detection,
                location: {
                    lat: lat ? Number(lat) : null,
                    long: long ? Number(long) : null
                },
                timestamp: new Date().toISOString()
            });


            const user = c.get('user');
            if (user) {
                await logUserHistory(user.uid, 'disease-detection', { lat, long }, detection);
            }
        } catch (logError) {
            console.error("Error logging disease prediction:", logError);

        }

        return c.json(detection);
    } catch (error) {
        console.error("Error detecting plant disease:", error);
        return c.json({ error: "Failed to detect plant disease" }, 500);
    }
});

predictionsRouter.post("/pest-detection", async (c) => {
    try {
        const body = await c.req.parseBody();
        const imageFile = body['image'];
        const lat = body['lat'];
        const long = body['long'];

        if (!imageFile || typeof imageFile === 'string') {
            return c.json({ error: "Image file is required" }, 400);
        }

        const buffer = await imageFile.arrayBuffer();
        const imageBuffer = Buffer.from(buffer);
        const mimeType = imageFile.type || "image/jpeg";

        const detection = await detectPest(imageBuffer, mimeType);


        try {

            await db.collection('prediction_logs').add({
                type: 'pest',
                result: detection,
                location: {
                    lat: lat ? Number(lat) : null,
                    long: long ? Number(long) : null
                },
                timestamp: new Date().toISOString()
            });


            const user = c.get('user');
            if (user) {
                await logUserHistory(user.uid, 'pest-detection', { lat, long }, detection);
            }
        } catch (logError) {
            console.error("Error logging pest prediction:", logError);
        }

        return c.json(detection);
    } catch (error) {
        console.error("Error detecting pest:", error);
        return c.json({ error: "Failed to detect pest" }, 500);
    }
});

predictionsRouter.get("/fertilizer-recommendation", async (c) => {
    const { n, p, k, crop } = c.req.query();
    if (!n || !p || !k || !crop) {
        return c.json({ error: "Missing required query parameters: n, p, k, crop" }, 400);
    }
    try {
        const recommendation = await generateFertilizerRecommendation(
            n as string,
            p as string,
            k as string,
            crop as string
        );

        const user = c.get('user');
        if (user) {
            await logUserHistory(user.uid, 'fertilizer-recommendation', { n, p, k, crop }, recommendation);
        }

        return c.json(recommendation);
    } catch (error) {
        console.error("Error generating fertilizer recommendation:", error);
        return c.json({ error: "Failed to generate fertilizer recommendation" }, 500);
    }
});

predictionsRouter.get("/logs", async (c) => {
    const { type } = c.req.query();

    try {
        let query: any = db.collection('prediction_logs');

        if (type) {
            query = query.where('type', '==', type);
        }

        const snapshot = await query.get();
        const logs = snapshot.docs.map((doc: any) => ({
            id: doc.id,
            ...doc.data()
        }));

        return c.json(logs);
    } catch (error) {
        console.error("Error fetching prediction logs:", error);
        return c.json({ error: "Failed to fetch prediction logs" }, 500);
    }
});

export default predictionsRouter;