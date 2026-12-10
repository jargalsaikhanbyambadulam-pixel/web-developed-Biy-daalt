// Алдаа 1: Массивыг sort() хийхэд эх массивыг шууд өөрчилж, тоон эрэмбэ буруу гардаг
export function buggySortScores(scores) {
  // Алдаа: [...scores].sort() нь тоог тэмдэгт мөрөөр ("10" < "2") эрэмбэлнэ
  return [...scores].sort();
}

// Алдаа 2: 0 утгыг falsy гэж үзээд анхдагч утгаар сольчихдог
export function buggyGetDiscount(discount) {
  // Алдаа: discount = 0 байхад || 10 болж 10 буцаана
  return discount || 10;
}

// Алдаа 3: Нийлбэр олохдоо эхлэх утга (accumulator)-ийг объект/тэмдэгт мөр болгож залгасан
export function buggySumPrices(prices) {
  // Алдаа: "" дээр тоо нэмэхэд нийлбэр биш текст залгагдана ("0100200")
  return prices.reduce((acc, item) => acc + item, "");
}