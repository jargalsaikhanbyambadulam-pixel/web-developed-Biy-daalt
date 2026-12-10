// 1. validateName(value): Хоёр захын зайг хасна. Хоосон биш, 2–50 тэмдэгт, тоо агуулахгүй.
function validateName(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    return { valid: false, message: "Нэр хоосон байж болохгүй." };
  }
  if (trimmed.length < 2 || trimmed.length > 50) {
    return { valid: false, message: "Нэр 2–50 тэмдэгтийн хооронд байна." };
  }
  if (/\d/.test(trimmed)) {
    return { valid: false, message: "Нэр тоо агуулахгүй байна." };
  }
  return { valid: true, message: "" };
}

// 2. validateEmail(value): Хоосон биш; «нэр@домэйн.өргөтгөл» хэлбэр (regex); зай агуулахгүй.
function validateEmail(value) {
  const raw = String(value ?? "");
  if (!raw.trim()) {
    return { valid: false, message: "И-мэйл хаяг хоосон байж болохгүй." };
  }
  if (/\s/.test(raw)) {
    return { valid: false, message: "И-мэйл хаяг хоосон зай агуулахгүй байна." };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(raw)) {
    return { valid: false, message: 'И-мэйл "нэр@домэйн.өргөтгөл" хэлбэртэй байна.' };
  }
  return { valid: true, message: "" };
}

// 3. validatePassword(value): Дор хаяж 8 тэмдэгт; хоосон зайгүй; үсэг (кирилл эсвэл латин) ба тоо агуулна.
function validatePassword(value) {
  const raw = String(value ?? "");
  if (raw.length < 8) {
    return { valid: false, message: "Нууц үг дор хаяж 8 тэмдэгттэй байна." };
  }
  if (/\s/.test(raw)) {
    return { valid: false, message: "Нууц үг хоосон зай агуулахгүй байна." };
  }
  const hasLetter = /[A-Za-zА-Яа-яЁёӨөҮү]/.test(raw);
  const hasDigit = /\d/.test(raw);
  if (!hasLetter || !hasDigit) {
    return { valid: false, message: "Нууц үг кирилл эсвэл латин үсэг болон тоо агуулна." };
  }
  return { valid: true, message: "" };
}

// 4. validateMessage(value): Хоёр захын зайг хасна. 10–500 тэмдэгт.
function validateMessage(value) {
  const trimmed = String(value ?? "").trim();
  if (trimmed.length < 10 || trimmed.length > 500) {
    return { valid: false, message: "Мессеж 10–500 тэмдэгтийн хооронд байна." };
  }
  return { valid: true, message: "" };
}