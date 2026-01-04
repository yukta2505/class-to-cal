import { NextResponse } from "next/server";
import path from "path";
import { exec } from "child_process";
import fs from "fs";

const TESSERACT_PATH = `"C:\\Program Files\\Tesseract-OCR\\tesseract.exe"`;

export async function POST(req) {
  try {
    const { filePath } = await req.json();

    const imagePath = path.join(process.cwd(), "public", filePath);
    const outputPath = imagePath.replace(/\.\w+$/, "");

    await new Promise((resolve, reject) => {
      exec(
        `${TESSERACT_PATH} "${imagePath}" "${outputPath}" -l eng --psm 4`,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    

    const text = fs.readFileSync(`${outputPath}.txt`, "utf8");

    console.log("===== RAW OCR TEXT =====");
console.log(text);
console.log("===== END OCR TEXT =====");


    return NextResponse.json({ text });
    
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "OCR failed" }, { status: 500 });
  }
}
