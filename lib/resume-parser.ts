// Extracts plain text from uploaded PDF or DOCX resume files
// Both pdf-parse and mammoth are dynamically imported inside function bodies
// to prevent Next.js from trying to bundle them at build time (they use Node fs/child_process)

// Accepts a file Buffer and its MIME type, returns extracted plain text
export async function parseResume(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === "application/pdf") {
    return parsePDF(buffer);
  }

  // Both Office Open XML (.docx) and older Word formats share this prefix
  if (mimeType.includes("wordprocessingml") || mimeType.includes("msword")) {
    return parseDOCX(buffer);
  }

  throw new Error(`Unsupported file type: ${mimeType}. Please upload a PDF or DOCX.`);
}

// Extracts text from a PDF buffer using pdf-parse
// Uses require() inside the function body so Next.js does not statically analyse
// the import at build time — pdf-parse reads test fixtures on module load which
// would crash the build when bundled for the browser
async function parsePDF(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse") as (buf: Buffer) => Promise<{ text: string }>;
  const data = await pdfParse(buffer); // data.text contains all extracted text
  return data.text.trim();
}

// Extracts text from a DOCX buffer using mammoth
async function parseDOCX(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth"); // dynamically import to stay server-side
  const result = await mammoth.extractRawText({ buffer }); // ignores formatting, gives plain text
  return result.value.trim();
}
