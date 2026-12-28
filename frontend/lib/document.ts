const documentExtensions = new Set(["md", "pdf", "ppt", "pptx"]);

export function getDocumentExtension(url: string) {
  const path = url.split(/[?#]/, 1)[0].toLowerCase();
  const extension = path.split(".").pop() || "";
  return documentExtensions.has(extension) ? extension : "md";
}

export function isPresentationDocument(extension: string) {
  return extension === "ppt" || extension === "pptx";
}

export function getDocumentDownloadUrl(url: string) {
  return url.includes("/upload/")
    ? url.replace("/upload/", "/upload/fl_attachment/")
    : url;
}
