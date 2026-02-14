import { useRef, useState } from "react";

const FileUpload = ({ title, onUpload, result }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const submit = async (event) => {
    event.preventDefault();
    if (!file) {
      setError("Please choose an Excel file");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await onUpload(file);
      setFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
          className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
        >
          {loading ? "Uploading..." : "Upload File"}
        </button>
      </form>

      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

      {result ? (
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          <p className="font-medium text-emerald-700">{result.message}</p>
          {result.processedRows !== undefined ? <p>Processed Rows: {result.processedRows}</p> : null}
          {Array.isArray(result.failures) && result.failures.length > 0 ? (
            <div className="mt-2">
              <p className="font-medium text-rose-700">Failures:</p>
              <ul className="list-disc pl-5">
                {result.failures.slice(0, 5).map((failure, idx) => (
                  <li key={`${failure.row}-${idx}`}>
                    Row {failure.row}: {failure.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default FileUpload;
