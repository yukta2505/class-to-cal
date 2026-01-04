import OpenAI from "openai";
import fs from "fs";
import path from "path";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function parseTimetableFromImage(filePath) {
  const absolutePath = path.join(process.cwd(), "public", filePath);
  const imageBuffer = fs.readFileSync(absolutePath);

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You extract structured timetables from images. Return only valid JSON."
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `
Extract the timetable from this image.

Rules:
- Ignore breaks (lunch, snacks, preparation).
- Each class must include:
  day, start_time, end_time, subject
- Use 24-hour time format.
- Days must be full names (Monday, Tuesday, etc.)
- Return ONLY valid JSON array.
`
          },
          {
            type: "image",
            image: imageBuffer
          }
        ]
      }
    ]
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content);
}
