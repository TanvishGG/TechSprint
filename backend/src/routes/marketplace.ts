import { Hono } from "hono";
import { db } from "../firebase.js";
import { authMiddleware, optionalAuthMiddleware } from "../middleware.js";
import type { DecodedIdToken } from "firebase-admin/auth";

type Variables = {
  user: DecodedIdToken;
};

const marketplaceRouter = new Hono<{ Variables: Variables }>();

marketplaceRouter.get("/", async (c) => {
  try {
    const { category } = c.req.query();
    let query = db.collection("marketplace").orderBy("createdAt", "desc");

    if (category) {
      query = query.where("category", "==", category);
    }

    const snapshot = await query.limit(50).get();

    const listings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return c.json(listings);
  } catch (error) {
    console.error("Error fetching marketplace listings:", error);
    return c.json({ error: "Failed to fetch listings" }, 500);
  }
});

marketplaceRouter.get("/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const doc = await db.collection("marketplace").doc(id).get();
    if (!doc.exists) {
      return c.json({ error: "Listing not found" }, 404);
    }
    return c.json({ id: doc.id, ...doc.data() });
  } catch (error) {
    return c.json({ error: "Failed to fetch listing" }, 500);
  }
});

marketplaceRouter.post("/", authMiddleware, async (c) => {
  const user = c.get("user");
  const { title, description, price, category, location, image, contactInfo } =
    await c.req.json();

  if (!title || !price || !category) {
    return c.json({ error: "Title, price, and category are required" }, 400);
  }

  try {
    const newListing = {
      title,
      description: description || "",
      price: Number(price),
      category,
      location: location || "",
      image: image || "",
      contactInfo: contactInfo || "",
      sellerId: user.uid,
      sellerName: user.name || "Anonymous",
      createdAt: new Date().toISOString(),
      status: "active",
    };

    const docRef = await db.collection("marketplace").add(newListing);
    return c.json({ id: docRef.id, ...newListing }, 201);
  } catch (error) {
    console.error("Error creating listing:", error);
    return c.json({ error: "Failed to create listing" }, 500);
  }
});

marketplaceRouter.get("/user/me", authMiddleware, async (c) => {
  const user = c.get("user");
  try {
    const snapshot = await db
      .collection("marketplace")
      .where("sellerId", "==", user.uid)
      .orderBy("createdAt", "desc")
      .get();

    const listings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return c.json(listings);
  } catch (error) {
    console.error("Error fetching user listings:", error);
    return c.json({ error: "Failed to fetch user listings" }, 500);
  }
});

marketplaceRouter.delete("/:id", authMiddleware, async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  try {
    const docRef = db.collection("marketplace").doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return c.json({ error: "Listing not found" }, 404);
    }

    const listingData = doc.data();
    if (listingData?.sellerId !== user.uid) {
      return c.json({ error: "Unauthorized" }, 403);
    }

    await docRef.delete();
    return c.json({ message: "Listing deleted successfully" });
  } catch (error) {
    console.error("Error deleting listing:", error);
    return c.json({ error: "Failed to delete listing" }, 500);
  }
});

export default marketplaceRouter;
