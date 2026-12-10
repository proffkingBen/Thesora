import api from "./api.js";

// ASSUMPTIONS about your backend (change them here only if your backend differs):
// - GET /papers accepts: search, status, sortBy, order, page, limit
// - A paper has: id, title, author, abstract, publicationYear, tags, status, createdAt
// - The list comes back as { papers: [...], pagination: { total, totalPages } }
// - POST /papers expects multipart fields: file, title, author, abstract, publicationYear, tags
//   (tags is sent as a comma-separated string)
// - PATCH /papers/:id accepts: title, author, abstract, publicationYear

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return tags.map((tag) => (typeof tag === "string" ? tag : tag?.name ?? tag?.label)).filter(Boolean);
}

// Convert a backend paper into the shape our components use.
function normalizePaper(paper) {
  const p = paper ?? {};
  return {
    id: p.id,
    title: p.title,
    author: p.author ?? null,
    abstract: p.abstract ?? null,
    year: p.publicationYear ?? p.year ?? null,
    tags: normalizeTags(p.tags),
    status: p.status ?? null,
    uploadedAt: p.createdAt ?? p.uploadedAt ?? null,
  };
}

function pickPaper(body) {
  return body?.paper ?? body?.data?.paper ?? body?.data ?? body;
}

export async function getPapers(params, signal) {
  const response = await api.get("/papers", { params, signal });
  const body = response.data;

  const list = body?.papers ?? body?.data?.papers ?? body?.data ?? body ?? [];
  const papers = (Array.isArray(list) ? list : []).map(normalizePaper);

  const pagination = body?.pagination ?? body?.meta ?? body?.data?.pagination ?? {};
  const total = pagination.total ?? body?.total ?? papers.length;
  const limit = params?.limit ?? 10;
  const totalPages = pagination.totalPages ?? Math.max(1, Math.ceil(total / limit));

  return { papers, total, totalPages };
}

export async function getPaper(id, signal) {
  const response = await api.get(`/papers/${id}`, { signal });
  return normalizePaper(pickPaper(response.data));
}

export async function updatePaper(id, values) {
  const response = await api.patch(`/papers/${id}`, values);
  return normalizePaper(pickPaper(response.data));
}

// Sends the PDF and its details. onProgress receives a number from 0 to 100.
export async function uploadPaper(formData, { onProgress, signal } = {}) {
  const response = await api.post("/papers", formData, {
    signal,
    timeout: 0, // big files can take longer than the normal 30 second limit
    onUploadProgress: (event) => {
      if (event.total && onProgress) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });
  return normalizePaper(pickPaper(response.data));
}

export async function deletePaper(id) {
  await api.delete(`/papers/${id}`);
}

// Downloads the PDF as a Blob through the authorized endpoint
export async function downloadPaperFile(id, signal) {
  const response = await api.get(`/papers/${id}/download`, {
    responseType: "blob",
    signal,
    timeout: 0,
  });
  return response.data;
}
