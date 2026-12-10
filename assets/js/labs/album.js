const deepCloneList = (items) => {
  if (typeof structuredClone === "function") {
    return structuredClone(items);
  }
  return (Array.isArray(items) ? items : []).map((item) => ({
    ...item,
    tags: Array.isArray(item?.tags) ? [...item.tags] : []
  }));
};

export class Album {
  #photos;

  constructor(initialPhotos = []) {
    this.#photos = deepCloneList(initialPhotos);
  }

  get size() {
    return this.#photos.length;
  }

  get photos() {
    return deepCloneList(this.#photos);
  }

  find(id) {
    const found = this.#photos.find((p) => String(p.id) === String(id));
    return found ? deepCloneList([found])[0] : null;
  }

  add(photo) {
    const raw = { ...(photo ?? {}) };
    const maxId = this.#photos.reduce((max, p) => {
      const num = Number(p?.id);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);

    const hasValidId = raw.id !== undefined && raw.id !== null && String(raw.id).trim() !== "";
    const assignedId = hasValidId ? raw.id : maxId + 1;

    const newItem = {
      ...raw,
      id: assignedId,
      likes: typeof raw.likes === "number" && Number.isFinite(raw.likes) ? raw.likes : 0,
      tags: Array.isArray(raw.tags) ? [...raw.tags] : []
    };

    this.#photos.push(newItem);
    return deepCloneList([newItem])[0];
  }

  remove(id) {
    const before = this.#photos.length;
    this.#photos = this.#photos.filter((p) => String(p.id) !== String(id));
    return this.#photos.length < before;
  }

  like(id) {
    const target = this.#photos.find((p) => String(p.id) === String(id));
    if (!target) return null;
    target.likes = (Number(target.likes) || 0) + 1;
    return deepCloneList([target])[0];
  }

  toJSON() {
    return JSON.stringify(this.photos);
  }

  static from(json) {
    try {
      const parsed = typeof json === "string" ? JSON.parse(json) : json;
      if (!Array.isArray(parsed)) return new Album([]);
      return new Album(parsed);
    } catch (_) {
      return new Album([]);
    }
  }
}

export class FeaturedAlbum extends Album {
  #featuredThreshold;

  constructor(initialPhotos = [], featuredThreshold = 3) {
    super(initialPhotos);
    this.#featuredThreshold = Math.max(1, Number(featuredThreshold) || 3);
  }

  get featuredList() {
    return this.photos.filter((p) => (Number(p.likes) || 0) >= this.#featuredThreshold);
  }

  like(id) {
    const updated = super.like(id);
    if (!updated) return null;
    return {
      ...updated,
      isFeatured: (Number(updated.likes) || 0) >= this.#featuredThreshold
    };
  }
}