export const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".ppt", ".pptx", ".txt", ".md"];
export const ACCEPT_ATTR = ALLOWED_EXTENSIONS.join(",");
export const FORMAT_LABEL = "PDF, DOCX, PPT, PPTX, TXT or MD";

export function isAllowedFile(file) {
  const name = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension));
}
