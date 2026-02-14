import { useState } from "react";
import FileUpload from "../components/FileUpload";
import { uploadAtombergFile, uploadBajajFile } from "../api/uploadApi";

const UploadData = () => {
  const [bajajResult, setBajajResult] = useState(null);
  const [atombergResult, setAtombergResult] = useState(null);

  const handleBajaj = async (file) => {
    const data = await uploadBajajFile(file);
    setBajajResult(data);
  };

  const handleAtomberg = async (file) => {
    const data = await uploadAtombergFile(file);
    setAtombergResult(data);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Dataset Ingestion</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload Bajaj BOM first, then Atomberg production data to trigger inventory consumption.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <FileUpload title="Upload Bajaj BOM (Part Code, Component, Count)" onUpload={handleBajaj} result={bajajResult} />
        <FileUpload title="Upload Atomberg Production (Part Code, OK Count)" onUpload={handleAtomberg} result={atombergResult} />
      </div>
    </div>
  );
};

export default UploadData;
