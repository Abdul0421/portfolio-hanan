# Abdul Rasyid Fadhilah Hanan — Personal Portfolio & Studio CMS

Website portofolio pribadi dan **Admin Studio CMS** milik **Abdul Rasyid Fadhilah Hanan** (Mahasiswa Teknik Industri & AI/Full-Stack Developer), dibangun dengan **Next.js 16**, **React 19**, **TypeScript**, dan **GSAP**.

## Fitur Utama

- **Showcase Proyek, Karya Tulis & Sertifikasi**: Menampilkan proyek rekayasa perangkat lunak, AI/Computer Vision, sistem K3, esai/KTI, sertifikat kompetisi nasional, dan galeri aktivitas.
- **Animasi Interaktif**: Transisi halus dan animasi berbasis GSAP (@gsap/react).
- **Admin Studio CMS Terintegrasi**: Pengelolaan konten dinamis (proyek, kertas karya/KTI, sertifikat, keahlian, galeri) dengan autentikasi JWT (jose + cryptjs) dan penyimpanan media berbasis Vercel Blob / Netlify Blobs.
- **Siap Digunakan Ulang sebagai Template**: Struktur modular (pp/, components/, data/, lib/) sehingga mudah diadaptasi oleh mahasiswa maupun pengembang lain sebagai template portofolio open-source.

## Teknologi

- Next.js 16 (App Router) & React 19
- TypeScript
- GSAP (gsap, @gsap/react) & Lucide React
- Vercel Blob / Netlify Blobs, jose, cryptjs

## Menjalankan Secara Lokal

`ash
npm install
npm run dev
`

Buka [http://localhost:3000](http://localhost:3000) di peramban Anda.

Build produksi & pengecekan tipe:

`ash
npm run typecheck
npm run lint
npm run build
`

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).