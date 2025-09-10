const WORDS: string[] = [
  "kopi","awan","senja","hijau","pagi","bunga","bulan","bambu","air","rimba",
  "salju","lemon","teh","kawan","cahya","tenang","garis","embun","laut","nadi",
  "surya","rasa","damai","jaya","sinar","langit","taat","santun","lurus","aman"
];

function pickWord(): string {
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

export function generateReadablePassword(minLength: number = 8): string {
  const w1 = pickWord();
  const w2 = pickWord();
  let pwd = `${w1}${w2}`.toLowerCase();
  // Hindari karakter ambigu sudah implicit (pakai huruf kecil saja)
  if (pwd.length < minLength) {
    const needed = minLength - pwd.length;
    const digits = Math.random().toString().slice(2, 2 + needed);
    pwd = `${pwd}${digits}`;
  }
  return pwd;
}


