/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize server-side Gemini client
  const geminiApiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  
  if (geminiApiKey) {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } else {
    console.warn("GEMINI_API_KEY environment variable is not defined. AI consultant features will operate in standby mode.");
  }

  // API router: Sales Analysis Copilot
  app.post("/api/gemini/analyze", async (req, res) => {
    try {
      const { prompt, contextKPIs, contextQueryResults } = req.body;

      if (!ai) {
        return res.status(503).json({
          error: "Gemini API client is not configured. Please ensure GEMINI_API_KEY is provided in the Secrets panel."
        });
      }

      // Compose high-context retail expert prompt
      const systemInstruction = 
        `You are a brilliant Executive Retail Consultant & SQL Data Analyst. Your goal is to guide businesses through exploring their customer shopping behavior and sales metrics.
        Adopt a professional, quantitative, highly insightful, yet human and action-oriented tone.
        Reference specific figures from the context context, such as Fashion performance, target demographics of age 25–40, Credit Card payment preference, weekend skewness, and the top-tier 20% customers contribution of over 60% revenue.
        Give explicit, creative retail recommendations (such as loyalty programs, targeted campaigns, and discount strategies or stocking relocations) to improve revenue further. Keep responses crisp and formatted in beautiful Markdown tables or lists because the viewport has beautiful display columns!`;

      const finalPrompt = `
Context KPIs:
- Total revenue: $${contextKPIs?.totalRevenue ?? 'unknown'}
- Total customers: ${contextKPIs?.totalCustomers ?? 'unknown'}
- Total orders: ${contextKPIs?.totalOrders ?? 'unknown'}
- Average Order Value (AOV): $${contextKPIs?.averageOrderValue ?? 'unknown'}
- Average Customer Spend: $${contextKPIs?.averageCustomerSpend ?? 'unknown'}

${contextQueryResults ? `Active Database Query Results (SQL / EDA output): \n${JSON.stringify(contextQueryResults, null, 2)}` : ''}

User Prompt/Question/Instruction:
"${prompt}"

Please conduct the analysis or answer the question based on the provided dataset context.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: finalPrompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      res.json({
        text: response.text || "No response received from the analyst copilot.",
        modelUsed: "gemini-3.5-flash"
      });
    } catch (err: any) {
      console.error("Gemini API Error:", err);
      res.status(500).json({ error: err.message || "An error occurred while generating analysis from Gemini." });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date() });
  });

  // Vite Integration in Express
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start full-stack server:", err);
});
