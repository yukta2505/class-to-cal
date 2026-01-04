import { NextResponse } from "next/server";
import { parseTimetableFromImage } from "@/utils/visionParser";

export async function POST(req) {
  try {
    const { filePath } = await req.json();

    if (!filePath) {
      return NextResponse.json(
        { error: "File path missing" },
        { status: 400 }
      );
    }

    const timetable = await parseTimetableFromImage(filePath);

    return NextResponse.json({
      success: true,
      timetable
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Vision parsing failed" },
      { status: 500 }
    );
  }
}
