// Bank soal contoh Quiz Chaos.
// difficulty: 1-2 mudah, 3 sedang, 4-5 sulit.

export const questions = [
  { id: 1, category: "Geografi", difficulty: 1, question: "Apa ibu kota Jepang?", options: ["Seoul", "Tokyo", "Beijing", "Bangkok"], answer: 1, explanation: "Tokyo merupakan ibu kota Jepang.", points: 50, hint: "Kota ini berada di Pulau Honshu." },
  { id: 2, category: "Sains", difficulty: 1, question: "Planet apa yang dikenal sebagai Planet Merah?", options: ["Venus", "Mars", "Jupiter", "Saturnus"], answer: 1, explanation: "Mars tampak kemerahan karena mineral besi yang teroksidasi di permukaannya.", points: 50, hint: "Namanya terdiri dari empat huruf." },
  { id: 3, category: "Teknologi", difficulty: 2, question: "Apa kepanjangan dari CPU?", options: ["Central Processing Unit", "Computer Personal Utility", "Central Program User", "Control Power Unit"], answer: 0, explanation: "CPU adalah Central Processing Unit, bagian utama yang menjalankan instruksi komputer.", points: 100, hint: "Sering disebut sebagai otak komputer." },
  { id: 4, category: "Bahasa", difficulty: 2, question: "Apa antonim dari kata 'optimis'?", options: ["Aktif", "Pesimis", "Kreatif", "Realistis"], answer: 1, explanation: "Pesimis adalah sikap yang cenderung mengharapkan hasil buruk.", points: 100, hint: "Berawalan huruf P." },
  { id: 5, category: "Sejarah", difficulty: 3, question: "Kapan Indonesia memproklamasikan kemerdekaan?", options: ["1 Juni 1945", "17 Agustus 1945", "18 Agustus 1945", "10 November 1945"], answer: 1, explanation: "Proklamasi Kemerdekaan Indonesia dibacakan pada 17 Agustus 1945.", points: 150, hint: "Tanggal ini diperingati setiap tahun pada bulan Agustus." },
  { id: 6, category: "Matematika", difficulty: 3, question: "Berapakah hasil dari 15 × 4?", options: ["45", "50", "60", "65"], answer: 2, explanation: "15 dikalikan 4 sama dengan 60.", points: 150, hint: "10 × 4 ditambah 5 × 4." },
  { id: 7, category: "Sains", difficulty: 3, question: "Apa nama proses tumbuhan membuat makanan dengan bantuan cahaya?", options: ["Respirasi", "Fotosintesis", "Evaporasi", "Fermentasi"], answer: 1, explanation: "Fotosintesis menggunakan energi cahaya untuk membantu tumbuhan membuat makanan.", points: 150, hint: "Proses ini membutuhkan cahaya matahari." },
  { id: 8, category: "Geografi", difficulty: 3, question: "Garis khayal yang membagi bumi menjadi belahan utara dan selatan disebut apa?", options: ["Garis bujur", "Garis khatulistiwa", "Garis tanggal", "Garis lintang utara"], answer: 1, explanation: "Garis khatulistiwa berada pada lintang 0 derajat.", points: 150, hint: "Disebut juga ekuator." },
  { id: 9, category: "Teknologi", difficulty: 4, question: "Bahasa yang umum digunakan untuk memberi struktur pada halaman web adalah?", options: ["HTML", "SQL", "Python", "C++"], answer: 0, explanation: "HTML digunakan untuk menyusun struktur konten halaman web.", points: 200, hint: "Kepanjangannya HyperText Markup Language." },
  { id: 10, category: "Sejarah", difficulty: 4, question: "Organisasi ASEAN didirikan melalui deklarasi yang ditandatangani di kota mana?", options: ["Jakarta", "Bangkok", "Manila", "Kuala Lumpur"], answer: 1, explanation: "Deklarasi Bangkok ditandatangani pada 8 Agustus 1967.", points: 200, hint: "Kota ini merupakan ibu kota Thailand." },
  { id: 11, category: "Budaya", difficulty: 1, question: "Angklung merupakan alat musik tradisional dari provinsi mana?", options: ["Jawa Barat", "Bali", "Papua", "Sumatera Utara"], answer: 0, explanation: "Angklung dikenal sebagai alat musik tradisional masyarakat Sunda di Jawa Barat.", points: 50, hint: "Daerahnya dikenal dengan budaya Sunda." },
  { id: 12, category: "Olahraga", difficulty: 2, question: "Dalam sepak bola, berapa jumlah pemain dari satu tim yang berada di lapangan pada awal pertandingan?", options: ["9", "10", "11", "12"], answer: 2, explanation: "Satu tim sepak bola memainkan 11 pemain di lapangan.", points: 100, hint: "Termasuk satu penjaga gawang." },
  { id: 13, category: "Sains", difficulty: 1, question: "Apa rumus kimia air?", options: ["CO2", "H2O", "O2", "NaCl"], answer: 1, explanation: "Molekul air tersusun dari dua atom hidrogen dan satu atom oksigen.", points: 50, hint: "Terdiri dari hidrogen dan oksigen." },
  { id: 14, category: "Geografi", difficulty: 2, question: "Benua terbesar di dunia adalah?", options: ["Afrika", "Eropa", "Asia", "Australia"], answer: 2, explanation: "Asia merupakan benua terbesar berdasarkan luas wilayah.", points: 100, hint: "Indonesia berada di benua ini." },
  { id: 15, category: "Matematika", difficulty: 3, question: "Jika sebuah bilangan dikalikan 3 hasilnya 27, berapakah bilangan tersebut?", options: ["6", "8", "9", "12"], answer: 2, explanation: "27 dibagi 3 sama dengan 9.", points: 150, hint: "Gunakan 27 ÷ 3." },
  { id: 16, category: "Teknologi", difficulty: 4, question: "Apa fungsi utama DNS di internet?", options: ["Mengenkripsi semua file", "Menerjemahkan nama domain ke alamat IP", "Menyimpan kata sandi", "Mempercepat monitor"], answer: 1, explanation: "DNS membantu menerjemahkan nama domain menjadi alamat IP yang digunakan untuk menemukan server.", points: 200, hint: "DNS menghubungkan nama website dengan alamat numerik." },
  { id: 17, category: "Sejarah", difficulty: 5, question: "Naskah proklamasi kemerdekaan Indonesia dirumuskan di rumah siapa?", options: ["Ahmad Soebardjo", "Laksamana Tadashi Maeda", "Mohammad Hatta", "Sutan Sjahrir"], answer: 1, explanation: "Perumusan naskah proklamasi dilakukan di rumah Laksamana Tadashi Maeda.", points: 300, hint: "Tokoh tersebut adalah perwira angkatan laut Jepang." },
  { id: 18, category: "Sains", difficulty: 4, question: "Satuan SI untuk kuat arus listrik adalah?", options: ["Volt", "Ohm", "Ampere", "Watt"], answer: 2, explanation: "Ampere adalah satuan SI untuk kuat arus listrik.", points: 200, hint: "Simbol satuannya adalah A." },
  { id: 19, category: "Budaya", difficulty: 5, question: "Tari Kecak berasal dari daerah mana?", options: ["Bali", "Aceh", "Jawa Timur", "Sulawesi Selatan"], answer: 0, explanation: "Tari Kecak berkembang di Bali dan dikenal dengan paduan suara 'cak' para penarinya.", points: 300, hint: "Daerah ini terkenal dengan Ubud dan Denpasar." },
  { id: 20, category: "Geografi", difficulty: 5, question: "Ibu kota negara Kanada adalah?", options: ["Toronto", "Vancouver", "Ottawa", "Montreal"], answer: 2, explanation: "Ottawa merupakan ibu kota Kanada.", points: 300, hint: "Bukan Toronto atau Vancouver." }
];

export const difficultyGroups = {
  easy: [1, 2],
  medium: [3],
  hard: [4, 5]
};

export function getDifficultyBand(level) {
  if (level <= 2) return "easy";
  if (level === 3) return "medium";
  return "hard";
}
