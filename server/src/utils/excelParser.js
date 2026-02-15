import xlsx from "xlsx";

export const parseExcelFile = (filePath) => {
  const workbook = xlsx.readFile(filePath, { cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return [];
  }

  const sheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(sheet, {
    defval: null,
    raw: false,
    blankrows: false
  });
};

export const parseExcelFileAsMatrix = (filePath) => {
  const workbook = xlsx.readFile(filePath, { cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return [];
  }

  const sheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    raw: false,
    blankrows: false
  });
};

const normalizeHeader = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

export const pickColumn = (row, candidates) => {
  const normalizedMap = new Map();
  for (const [key, value] of Object.entries(row)) {
    normalizedMap.set(normalizeHeader(key), value);
  }

  for (const key of candidates) {
    const directValue = row[key];
    if (directValue !== undefined && directValue !== null && directValue !== "") {
      return directValue;
    }

    const normalizedValue = normalizedMap.get(normalizeHeader(key));
    if (normalizedValue !== undefined && normalizedValue !== null && normalizedValue !== "") {
      return normalizedValue;
    }
  }
  return null;
};
