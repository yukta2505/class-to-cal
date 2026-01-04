"use client";

import { useState } from "react";

export default function UploadBox({ onFileSelect }) {
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    setFile(selected);
    onFileSelect(selected);
  };

  return (
    <div className="border-2 border-dashed border-gray-400 rounded-lg p-8 w-full max-w-md text-center">
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf"
        onChange={handleFileChange}
        className="hidden"
        id="fileUpload"
      />

      <label
        htmlFor="fileUpload"
        className="cursor-pointer flex flex-col items-center gap-2"
      >
        <span className="text-lg font-medium">
          Click to upload timetable
        </span>
        <span className="text-sm text-gray-500">
          JPG, PNG or PDF
        </span>
      </label>

      {file && (
        <p className="mt-4 text-sm text-green-600">
          Selected: {file.name}
        </p>
      )}
    </div>
  );
}
