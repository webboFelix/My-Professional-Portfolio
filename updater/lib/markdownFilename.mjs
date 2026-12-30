/**
 * @param {string} fileName
 * @returns {string}
 */
export function slugifyMarkdownFilename(fileName) {
  return fileName
    .replace(/\.md$/i, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
