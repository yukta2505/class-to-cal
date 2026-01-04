//import { NextResponse } from "next/server";
// import OpenAI from "openai";

// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY
// });

// export async function POST(req) {
//   try {
//     const { text } = await req.json();

//     const prompt = `
// You are given OCR-extracted text of a college timetable.

// TASK:
// Convert it into structured JSON.

// RULES:
// - Days should be keys (Monday, Tuesday, etc.)
// - Each day contains an array of classes
// - Each class must include:
//   - subject
//   - type (Lecture/Lab)
//   - start_time
//   - end_time
// - Use 24-hour time format
// - Ignore teacher names and room numbers unless helpful
// - If times are missing, infer from context or leave null
// - Output ONLY valid JSON, no explanation

// OCR TEXT:
// ${text}
// `;

//     const response = await openai.chat.completions.create({
//       model: "gpt-4o-mini",
//       messages: [{ role: "user", content: prompt }],
//       temperature: 0
//     });

//     const timetableJson = response.choices[0].message.content;

//     return NextResponse.json({
//       timetable: JSON.parse(timetableJson)
//     });
//   } catch (err) {
//     console.error(err);
//     return NextResponse.json(
//       { error: "Failed to parse timetable" },
//       { status: 500 }
//     );
//   }
// }




import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

export async function POST(req) {
  try {
    const { text } = await req.json();

    // 1️⃣ Clean OCR text a bit
    const cleanedText = text
      .replace(/\n+/g, "\n")
      .replace(/\s{2,}/g, " ")
      .replace(/NN/g, "PM")
      .replace(/AM\s*-/g, "AM - ")
      .replace(/PM\s*-/g, "PM - ")
      .trim();

    // 2️⃣ Strong prompt for table reconstruction
    const prompt = `
You are given OCR-extracted text from a WEEKLY COLLEGE TIMETABLE.

IMPORTANT CONTEXT:
- The timetable originally had columns for DAYS and rows for TIME.
- OCR has LOST table structure.
- Repeated subjects usually mean the SAME class happens on MULTIPLE DAYS.
- DO NOT collapse repeated subjects into one entry.
- CREATE entries for EACH DAY separately.

DAYS:
Monday, Tuesday, Wednesday, Thursday, Friday, Saturday

TASK:
Reconstruct the timetable into structured JSON.

RULES:
- Each day MUST exist as a key (even if empty)
- Each day contains an array of classes
- Each class must include:
  - subject
  - type ("Lecture", "Lab", or "Break")
  - start_time (24-hour format)
  - end_time (24-hour format)
- If time is unclear, infer from nearby lines
- If impossible, use null
- NEVER merge classes across days
- Output ONLY valid JSON
- NO markdown
- NO explanations

MERGING RULES:
- If subject is split across consecutive lines, merge it
  Example: "Science" + "Technology" → "Science and Technology"
- If "and" appears between fragments, they belong to the SAME class

INCLUDE NON-ACADEMIC EVENTS:
- Snacks and Break
- Lunch and Nap Break
- Assembly
- Preparation
Use type = "Break"

OCR TEXT:
${cleanedText}
`;

    // 3️⃣ Call Groq
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      temperature: 0
    });

    let raw = completion.choices[0].message.content || "";

    // 4️⃣ Remove markdown if any
    raw = raw.replace(/```json/i, "").replace(/```/g, "").trim();

    // 5️⃣ Extract JSON safely
    const firstBrace = raw.indexOf("{");
    const lastBrace = raw.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) {
      throw new Error("No JSON found in AI response");
    }

    const jsonText = raw.substring(firstBrace, lastBrace + 1);

    // 6️⃣ Parse JSON
    const timetable = JSON.parse(jsonText);

    // 7️⃣ Ensure all days exist
    const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday"
    ];

    for (const day of days) {
      if (!Array.isArray(timetable[day])) {
        timetable[day] = [];
      }
    }

    // 8️⃣ Normalize time values
    const normalizeTime = (t) => {
      if (!t) return null;
      if (/^\d:\d{2}$/.test(t)) return "0" + t;
      return t;
    };

    for (const day of days) {
      timetable[day] = timetable[day].map((c) => ({
        subject: c.subject || "Unknown",
        type: c.type || "Lecture",
        start_time: normalizeTime(c.start_time),
        end_time: normalizeTime(c.end_time)
      }));
    }

    // 9️⃣ Return final clean timetable
    return NextResponse.json({
      success: true,
      timetable
    });

  } catch (err) {
    console.error("Parse timetable error:", err);
    return NextResponse.json(
      { error: "Groq parsing failed" },
      { status: 500 }
    );
  }
}
