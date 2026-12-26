#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile(filePath) {
  const vars = {};
  try {
    const content = readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      vars[key] = value;
    }
  } catch {
    // ignore missing file
  }
  return vars;
}

const envFile = loadEnvFile(resolve(process.cwd(), "backend", ".env"));
const apiKey = (process.env.GEMINI_API_KEY || envFile.GEMINI_API_KEY || "").trim();
const model = (process.env.LLM_MODEL || envFile.LLM_MODEL || "gemini-3.5-flash-lite").trim();

if (!apiKey) {
  console.error("ERROR: GEMINI_API_KEY is missing in process.env and backend/.env");
  process.exit(1);
}

const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 8000);

try {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: "Reply with exactly: PONG" }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 16 },
    }),
    signal: controller.signal,
  });

  const textBody = await response.text();
  if (!response.ok) {
    let message = textBody;
    try {
      const parsed = JSON.parse(textBody);
      message = parsed?.error?.message || parsed?.error?.status || textBody;
    } catch {
      // keep raw text
    }
    console.error(`ERROR (${response.status}) for model "${model}": ${message}`);
    process.exit(1);
  }

  let reply = "";
  try {
    const parsed = JSON.parse(textBody);
    reply =
      parsed?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "(empty text)";
  } catch {
    reply = "(unparsed JSON response)";
  }

  console.log(`OK: Gemini responded using model "${model}" -> ${reply}`);
} catch (err) {
  if (err?.name === "AbortError") {
    console.error(`ERROR: Gemini request timed out after 8s for model "${model}"`);
  } else {
    console.error(`ERROR: Gemini request failed: ${err?.message || String(err)}`);
  }
  process.exit(1);
} finally {
  clearTimeout(timer);
}
