"use client";

import { useState } from "react";
import UploadBox from "@/components/UploadBox";
import Loader from "@/components/Loader";

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [timetable, setTimetable] = useState(null);

  const handleUpload = async () => {
  if (!selectedFile) return;

  setLoading(true);

  const formData = new FormData();
  formData.append("file", selectedFile);

  try {
    // STEP 1: Upload image
    const uploadRes = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });

    const uploadData = await uploadRes.json();
    if (!uploadRes.ok) throw new Error(uploadData.error);

    // STEP 2: Vision API
    // const visionRes = await fetch("/api/vision", {
    //   method: "POST",
    //   headers: { "Content-Type": "application/json" },
    //   body: JSON.stringify({ filePath: uploadData.filePath })
    // });

    // const visionData = await visionRes.json();
    // if (!visionRes.ok) throw new Error(visionData.error);

    // STEP 2: OCR (Tesseract)
const ocrRes = await fetch("/api/ocr", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ filePath: uploadData.filePath })
});

const ocrData = await ocrRes.json();
if (!ocrRes.ok) throw new Error(ocrData.error);

console.log("Extracted Text:", ocrData.text);
setTimetable(ocrData.text);

const parseRes = await fetch("/api/parse-timetable", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ text: ocrData.text })
});

const parseData = await parseRes.json();
setTimetable(parseData.timetable);



const downloadRes = await fetch("/api/generate-ics", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ timetable: parseData.timetable })
});

const blob = await downloadRes.blob();
const url = window.URL.createObjectURL(blob);

const a = document.createElement("a");
a.href = url;
a.download = "timetable.ics";
a.click();

window.URL.revokeObjectURL(url);




    alert("Timetable processed!");
  } catch (err) {
    console.error(err);
    alert("Process failed");
  } finally {
    setLoading(false);
  }
};




  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-bold">Upload Timetable</h1>

      <UploadBox onFileSelect={setSelectedFile} />

      <button
        onClick={handleUpload}
        disabled={!selectedFile || loading}
        className="bg-black text-white px-6 py-2 rounded disabled:opacity-50"
      >
        {loading ? <Loader /> : "Upload & Convert"}
      </button>

      {/* TEMP debug output */}
      {timetable && (
  <pre className="mt-6 p-4 bg-gray-100 rounded text-sm max-w-4xl overflow-auto">
    {JSON.stringify(timetable, null, 2)}
  </pre>
)}

    </div>
  );
}
