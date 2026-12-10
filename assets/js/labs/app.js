import { Album } from "./album.js";
import { filterByTag, searchByTitle, sortByDate, sortByLikes } from "./photoTools.js";

const initialPhotos = [
  { id: 1, title: "Туул гол", place: "Улаанбаатар", date: "2026-10-12", likes: 4, tags: ["байгаль", "ус"] },
  { id: 2, title: "Хөвсгөл нуур", place: "Хөвсгөл", date: "2026-11-05", likes: 7, tags: ["байгаль", "аялал"] },
  { id: 3, title: "Шүүлтүүрийн станц", place: "Дархан", date: "2026-12-01", likes: 2, tags: ["технологи"] }
];

const album = new Album(initialPhotos);

const uiState = {
  tag: "all",
  query: "",
  sortBy: "date-desc"
};

export function currentList() {
  const byTag = filterByTag(album.photos, uiState.tag);
  const byQuery = searchByTitle(byTag, uiState.query);
  if (uiState.sortBy === "likes-desc") return sortByLikes(byQuery, "desc");
  if (uiState.sortBy === "likes-asc") return sortByLikes(byQuery, "asc");
  if (uiState.sortBy === "date-asc") return sortByDate(byQuery, "asc");
  return sortByDate(byQuery, "desc");
}

function refreshView() {
  if (typeof renderCards === "function") {
    renderCards(currentList());
  }
}

// Like товчны listener (event delegation)
document.addEventListener("click", (e) => {
  const likeBtn = e.target.closest("[data-like-id]");
  if (!likeBtn) return;
  const id = likeBtn.dataset.likeId;
  album.like(id);
  refreshView();
});

// Шүүлтийн listener-үүд (ангилал, хайлт, эрэмбэ)
const tagFilterEl = document.getElementById("tagFilter");
const searchInputEl = document.getElementById("searchInput");
const sortSelectEl = document.getElementById("sortSelect");

tagFilterEl?.addEventListener("change", (e) => {
  uiState.tag = e.target.value || "all";
  refreshView();
});

searchInputEl?.addEventListener("input", (e) => {
  uiState.query = e.target.value || "";
  refreshView();
});

sortSelectEl?.addEventListener("change", (e) => {
  uiState.sortBy = e.target.value || "date-desc";
  refreshView();
});

// Нэмэх form (нэр, газар, огноо) + Лаб 9 validator-уудтай холболт
const addPhotoForm = document.getElementById("addPhotoForm");
const addPhotoFeedback = document.getElementById("addPhotoFeedback");

addPhotoForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const nameVal = document.getElementById("photoName")?.value ?? "";
  const placeVal = document.getElementById("photoPlace")?.value ?? "";
  const dateVal = (document.getElementById("photoDate")?.value ?? "").trim();

  const nameCheck = typeof validateName === "function"
    ? validateName(nameVal)
    : { valid: nameVal.trim().length >= 2, message: "Нэр буруу байна." };

  const placeCheck = typeof validateName === "function"
    ? validateName(placeVal)
    : { valid: placeVal.trim().length >= 2, message: "Газрын нэр буруу байна." };

  if (!nameCheck.valid) {
    if (addPhotoFeedback) addPhotoFeedback.textContent = nameCheck.message;
    return;
  }
  if (!placeCheck.valid) {
    if (addPhotoFeedback) addPhotoFeedback.textContent = placeCheck.message;
    return;
  }
  if (!dateVal) {
    if (addPhotoFeedback) addPhotoFeedback.textContent = "Огноог заавал оруулна уу.";
    return;
  }

  album.add({
    title: nameVal.trim(),
    place: placeVal.trim(),
    date: dateVal
  });

  if (addPhotoFeedback) addPhotoFeedback.textContent = "Зураг цомогт нэмэгдлээ.";
  addPhotoForm.reset();
  refreshView();
});

refreshView();