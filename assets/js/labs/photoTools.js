const clonePhotos = (photos) =>
  Array.isArray(photos)
    ? photos.map((p) => ({
        ...p,
        tags: Array.isArray(p?.tags) ? [...p.tags] : []
      }))
    : [];

export const filterByTag = (photos, tag) => {
  const list = clonePhotos(photos);
  const target = String(tag ?? "").trim().toLowerCase();
  if (!target || target === "all" || target === "бүгд") return list;
  return list.filter((p) => Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase() === target));
};

export const searchByTitle = (photos, query) => {
  const list = clonePhotos(photos);
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return list;
  return list.filter((p) => {
    const title = String(p.title ?? "").toLowerCase();
    const place = String(p.place ?? "").toLowerCase();
    return title.includes(q) || place.includes(q);
  });
};

export const sortByDate = (photos, dir = "desc") => {
  const list = clonePhotos(photos);
  const factor = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    const ta = new Date(a.date ?? 0).getTime() || 0;
    const tb = new Date(b.date ?? 0).getTime() || 0;
    return (ta - tb) * factor;
  });
};

export const sortByLikes = (photos, dir = "desc") => {
  const list = clonePhotos(photos);
  const factor = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => ((Number(a.likes) || 0) - (Number(b.likes) || 0)) * factor);
};

export const topLiked = (photos, limit = 3) => {
  const n = Math.max(0, Math.floor(Number(limit) || 0));
  return sortByLikes(photos, "desc").slice(0, n);
};

export const uniqueTags = (photos) => {
  const list = clonePhotos(photos);
  const all = list.flatMap((p) => (Array.isArray(p.tags) ? p.tags : []));
  return [...new Set(all.map((t) => String(t).trim()).filter(Boolean))];
};

export const totalLikes = (photos) => {
  const list = clonePhotos(photos);
  return list.reduce((sum, p) => sum + (Number(p.likes) || 0), 0);
};

// Нэмэлт даалгавар: Object.groupBy ашиглан газар/байршлаар бүлэглэх
export const groupByPlace = (photos) => {
  const list = clonePhotos(photos).map((p) => ({
    ...p,
    place: String(p.place ?? "").trim() || "Тодорхойгүй"
  }));
  if (typeof Object.groupBy === "function") {
    return Object.groupBy(list, (item) => item.place);
  }
  return list.reduce((acc, item) => {
    const key = item.place;
    acc[key] = [...(acc[key] || []), item];
    return acc;
  }, {});
};