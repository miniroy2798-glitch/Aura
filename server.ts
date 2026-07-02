import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "100mb" }));
  app.use(express.urlencoded({ limit: "100mb", extended: true }));

  // API routes FIRST
  app.post("/api/generate-collage", async (req, res) => {
    try {
      const { images, style = "polaroid" } = req.body; // array of base64 data URIs
      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: "Missing images" });
      }

      if (!process.env.GEMINI_API_KEY) {
        throw new Error("Missing GEMINI_API_KEY");
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let styleRules = [];
      let itemSchema = "";
      
      if (style === "grid") {
        itemSchema = `
               "type": "image",
               "index": <number referencing the original order: 0 to N-1>,
               "x": <number: 0 - 800 representing center X coordinate>,
               "y": <number: 0 - 800 representing center Y coordinate>,
               "width": <number: exact width in pixels>,
               "height": <number: exact height in pixels>,
               "rotation": 0,
               "scale": 1,
               "zIndex": <integer>`;
        styleRules = [
          "1. Create a structured, elegant MULTI-PHOTO GRID layout (like a modern photo frame).",
          "2. Set 'rotation': 0 and 'scale': 1 for all image items.",
          "3. YOU MUST calculate precise 'x', 'y', 'width', and 'height' for each image item so they form a perfect geometric grid covering the 800x800 canvas (leaving small 10-20px margins/gaps). Do NOT overlap images. IMPORTANT: 'x' and 'y' represent the absolute CENTER coordinates of the image.",
          "4. Add 4 to 8 SVG doodles to decorate the collage boundaries or intersections, using the allowed 'doodleName' types."
        ];
      } else if (style === "polaroid") {
        itemSchema = `
               "type": "image",
               "index": <number referencing the original order: 0 to N-1>,
               "x": <number: 0 - 800 representing center X coordinate>,
               "y": <number: 0 - 800 representing center Y coordinate>,
               "rotation": <number: rotation angle in degrees, usually between -15 and 15>,
               "scale": <number: usually between 0.8 and 1.2>,
               "zIndex": <integer>`;
        styleRules = [
          "1. Create a scattered, overlapping polaroid-style layout.",
          "2. Distribute the images gracefully across the 800x800 canvas. Allow them to slightly overlap.",
          "3. Vary the 'rotation' slightly between -15 and +15 degrees to make it feel organic and tossed.",
          "4. DO NOT include 'width' and 'height' for images. The UI will render them as polaroids.",
          "5. Add 4 to 6 scattered SVG doodles complementing the vibe."
        ];
      } else { // scrapbook
        itemSchema = `
               "type": "image",
               "index": <number referencing the original order: 0 to N-1>,
               "x": <number: 0 - 800 representing center X coordinate>,
               "y": <number: 0 - 800 representing center Y coordinate>,
               "rotation": <number: rotation angle in degrees, usually between -25 and 25>,
               "scale": <number: usually between 0.7 and 1.4>,
               "zIndex": <integer>`;
        styleRules = [
          "1. Create a messy, creative Y2K scrapbook layout.",
          "2. Overlap images heavily, like stickers in a book. Cluster them in interesting ways.",
          "3. Use distinct rotations (-25 to 25 degrees) and different scales.",
          "4. DO NOT include 'width' and 'height' for images.",
          "5. Add 8 to 12 SVG doodles everywhere (stars, sparkles, hearts) scaling and rotating them playfully."
        ];
      }

      const contents = [
        "You are an expert scrapbook layout designer. I will provide you with a set of pictures. Please generate a beautiful digital memory collage layout for them.",
        "Your output must be a single JSON object with the following schema:",
        `{
          "layoutStyle": "MUST BE EXACTLY '${style}'",
          "backgroundColor": "A CSS hex color code, fitting the theme requested.",
          "theme": "A short phrase describing the mood",
          "items": [
             {
${itemSchema}
             },
             {
               "type": "doodle",
               "doodleName": "A string, one of: 'star', 'sparkle', 'heart', 'swirl', 'flower', 'arrow', 'scribble'",
               "color": "A CSS hex color string for the doodle",
               "x": <number>,
               "y": <number>,
               "rotation": <number>,
               "scale": <number>,
               "zIndex": <integer>
             }
          ]
        }`,
        "CRITICAL LAYOUT RULES:",
        "CRITICAL: Analyze the visual content of every image. NO FACES OR PEOPLE should be blocked/obscured by overlapping photos or doodles. If images overlap, adjust their `x`, `y`, `scale`, and `zIndex` to ensure every person remains clearly visible.",
        ...styleRules
      ];

      for (let i = 0; i < images.length; i++) {
        // Base64 string looks like: "data:image/jpeg;base64,/9j/4AAQSk..."
        const match = images[i].match(/^data:(image\/[a-z]+);base64,(.+)$/);
        if (match) {
          contents.push({
            inlineData: {
              data: match[2],
              mimeType: match[1]
            }
          });
        }
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
            responseMimeType: "application/json"
        }
      });

      let json = response.text;
      if (!json) {
        throw new Error("No response from AI");
      }
      
      const parsed = JSON.parse(json);
      res.json(parsed);
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message || "Failed to generate collage" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Express App Error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log("Server running on http://localhost:" + PORT);
  });
}

startServer();
