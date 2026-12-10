export const withDefaultMeta = (photo, defaults = {}) => {
  const { title = "Гарчиггүй зураг", place = "Улаанбаатар", date = "2026-12-09", likes = 0, tags = [], ...restDef } =
    defaults ?? {};
  const { tags: pTags, ...restPhoto } = photo ?? {};
  return {
    ...restDef,
    title,
    place,
    date,
    likes,
    ...restPhoto,
    tags: Array.isArray(pTags) ? [...pTags] : [...tags]
  };
};

export const renameField = (obj, oldKey, newKey) => {
  if (!obj || typeof obj !== "object" || !(oldKey in obj) || oldKey === newKey) {
    return { ...(obj ?? {}) };
  }
  const { [oldKey]: oldVal, ...rest } = obj;
  return {
    ...rest,
    [newKey]: oldVal
  };
};

export const toggleLikeProp = (photo, delta = 1) => {
  const current = { ...(photo ?? {}) };
  const currentLikes = Number(current.likes) || 0;
  const nextLikes = Math.max(0, currentLikes + (Number(delta) || 1));
  return {
    ...current,
    likes: nextLikes,
    liked: nextLikes > currentLikes
  };
};

export const pickFields = (obj, keys = []) => {
  const source = obj ?? {};
  const keySet = new Set(Array.isArray(keys) ? keys : []);
  return Object.fromEntries(Object.entries(source).filter(([k]) => keySet.has(k)));
};

export const omitFields = (obj, keys = []) => {
  const source = obj ?? {};
  const keySet = new Set(Array.isArray(keys) ? keys : []);
  return Object.fromEntries(Object.entries(source).filter(([k]) => !keySet.has(k)));
};

export const mergePhotoPatch = (photo, patch = {}) => {
  const base = { ...(photo ?? {}) };
  const { tags: patchTags, ...restPatch } = patch ?? {};
  return {
    ...base,
    ...restPatch,
    tags: Array.isArray(patchTags) ? [...patchTags] : Array.isArray(base.tags) ? [...base.tags] : []
  };
};

export const extractSummary = (photo) => {
  const { id, title = "", place = "", date = "", likes = 0 } = photo ?? {};
  return { id, title, place, date, likes: Number(likes) || 0 };
};

export const indexById = (items = []) => {
  const list = Array.isArray(items) ? items : [];
  return list.reduce((acc, item) => {
    if (item && item.id !== undefined && item.id !== null) {
      acc[String(item.id)] = {
        ...item,
        ...(Array.isArray(item.tags) ? { tags: [...item.tags] } : {})
      };
    }
    return acc;
  }, {});
};