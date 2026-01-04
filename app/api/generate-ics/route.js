import { NextResponse } from "next/server";
import { createEvents } from "ics";

export async function POST(req) {
  try {
    const { timetable } = await req.json();

    const events = [];

    for (const day in timetable) {
      for (const cls of timetable[day]) {
        if (!cls.start_time || !cls.end_time) continue;

        // Convert day → date (next occurrence)
        const date = getNextDate(day);

        const [sh, sm] = cls.start_time.split(":").map(Number);
        const [eh, em] = cls.end_time.split(":").map(Number);

        events.push({
          title: cls.subject,
          start: [date.year, date.month, date.day, sh, sm],
          end: [date.year, date.month, date.day, eh, em],
          description: cls.type,
        });
      }
    }

    const { error, value } = createEvents(events);

    if (error) throw error;

    return new NextResponse(value, {
      headers: {
        "Content-Type": "text/calendar",
        "Content-Disposition": 'attachment; filename="timetable.ics"',
      },
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Calendar generation failed" },
      { status: 500 }
    );
  }
}

// 🔧 Helper: get next weekday date
function getNextDate(day) {
  const map = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const target = map[day];
  const today = new Date();

  const diff = (target + 7 - today.getDay()) % 7 || 7;
  today.setDate(today.getDate() + diff);

  return {
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
  };
}
