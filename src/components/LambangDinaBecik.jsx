/**
 * ============================================================================
 *  Komponen: Lambang Dina Becik
 * ============================================================================
 *  Lambang berbentuk **gunungan** (kayon, pembuka wayang kulit) dengan rongga
 *  ogee — bentuk lengkung khas ornamen Jawa. Maknanya sejalan dengan aplikasi:
 *  gunungan adalah pembuka cerita, seperti aplikasi ini membantu memilih
 *  "hari baik" pembuka hajatan.
 *
 *  Kenapa satu path dengan `fillRule="evenodd"`:
 *    - rongga di tengah menembus latar, jadi lambang bisa dipakai di atas
 *      panel gelap maupun krem tanpa warna kedua;
 *    - warna mengikuti `currentColor`, sehingga seluruhnya memakai design
 *      token Tailwind (`text-emas-400`, `text-sogan-900`, dst.) dan tidak ada
 *      warna hardcoded di komponen;
 *    - tetap tajam pada 16px (favicon) sampai 190px (halaman login).
 *
 *  Aksesibilitas: lambang selalu tampil berdampingan dengan teks "Dina Becik",
 *  jadi ditandai dekoratif (`aria-hidden`) agar tidak dibacakan dua kali.
 * ============================================================================
 */

/**
 * Geometri lambang dalam kanvas 64x64.
 * Path luar = siluet gunungan; path dalam = rongga ogee.
 */
const SILUET =
  'M32 7c1 7.6 4.6 13.6 9.2 20.4C47.7 36.6 55 44.4 55 49c0 5.8-10.3 9.4-23 9.4S9 54.8 9 49c0-4.6 7.3-12.4 13.8-21.6C27.4 20.6 31 14.6 32 7Z';

const RONGGA =
  'M32 27.5c1.5 4.9 7.6 9.8 7.6 16.2 0 5.7-3.4 8.7-7.6 8.7s-7.6-3-7.6-8.7c0-6.4 6.1-11.3 7.6-16.2Z';

export default function LambangDinaBecik({ ukuran = 24, className = '' }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 64 64"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={`${SILUET} ${RONGGA}`} />
    </svg>
  );
}
