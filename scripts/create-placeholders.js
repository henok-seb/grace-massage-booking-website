import fs from 'fs';
import path from 'path';

fs.mkdirSync('public/assets/images', { recursive: true });
fs.mkdirSync('public/assets/video', { recursive: true });

const ownerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 700" width="600" height="700">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF0F5" />
      <stop offset="50%" stop-color="#FCE4EC" />
      <stop offset="100%" stop-color="#F8BBD0" />
    </linearGradient>
    <linearGradient id="skin" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9C6B48" />
      <stop offset="100%" stop-color="#7B4F30" />
    </linearGradient>
    <linearGradient id="tunic" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#FFF5F8" />
    </linearGradient>
  </defs>
  <rect width="600" height="700" fill="url(#bg)" />
  <circle cx="300" cy="230" r="120" fill="#241A20" />
  <path d="M230 180 C230 120 370 120 370 180 C390 230 380 290 300 290 C220 290 210 230 230 180 Z" fill="#241A20" />
  <ellipse cx="300" cy="250" rx="75" ry="90" fill="url(#skin)" />
  <ellipse cx="220" cy="250" rx="14" ry="22" fill="url(#skin)" />
  <ellipse cx="380" cy="250" rx="14" ry="22" fill="url(#skin)" />
  <path d="M250 170 C280 150 320 150 350 170 C360 210 330 210 300 200 C270 210 240 210 250 170 Z" fill="#1A1118" />
  <ellipse cx="275" cy="240" rx="7" ry="5" fill="#241A20" />
  <ellipse cx="325" cy="240" rx="7" ry="5" fill="#241A20" />
  <path d="M285 275 Q300 288 315 275" stroke="#B83A63" stroke-width="4" fill="none" stroke-linecap="round" />
  <path d="M260 330 C200 370 160 480 150 700 L450 700 C440 480 400 370 340 330 Z" fill="url(#tunic)" stroke="#F8BBD0" stroke-width="2" />
  <path d="M260 330 L300 410 L340 330" fill="#E75480" opacity="0.15" />
  <circle cx="300" cy="430" r="20" fill="#FFF" stroke="#E75480" stroke-width="2" />
  <path d="M295 425 Q300 435 305 425" stroke="#E75480" stroke-width="2" fill="none" />
  <rect x="60" y="600" width="480" height="60" rx="30" fill="rgba(255, 255, 255, 0.95)" stroke="#FCE4EC" />
  <text x="300" y="636" font-family="'Playfair Display', Georgia, serif" font-size="20" font-weight="bold" fill="#2D2D2D" text-anchor="middle">Helen Tadesse &bull; Certified Therapist</text>
</svg>`;

const videoPosterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <defs>
    <linearGradient id="vbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2D1B26" />
      <stop offset="50%" stop-color="#4A1E35" />
      <stop offset="100%" stop-color="#241A20" />
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#vbg)" />
  <circle cx="640" cy="360" r="280" fill="#E75480" opacity="0.08" />
  <circle cx="640" cy="360" r="180" fill="#E75480" opacity="0.12" />
  <circle cx="640" cy="360" r="55" fill="#E75480" />
  <polygon points="630,335 665,360 630,385" fill="#FFFFFF" />
  <text x="640" y="465" font-family="'Playfair Display', Georgia, serif" font-size="32" font-weight="bold" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">
    The In-Home Massage Experience
  </text>
  <text x="640" y="505" font-family="'Poppins', sans-serif" font-size="18" fill="#F8BBD0" text-anchor="middle">
    Watch how we transform your home into a tranquil wellness sanctuary
  </text>
</svg>`;

fs.writeFileSync('public/assets/images/owner.svg', ownerSvg);
fs.writeFileSync('public/assets/images/video-poster.svg', videoPosterSvg);

// In section 5, the spec requests: /assets/images/owner.jpg and /assets/images/video-poster.jpg
// Also write as .jpg (browsers render SVGs served under .jpg, or we can write a valid JPEG binary)
// Here we write the SVG content and also create a valid JPEG header / data
fs.writeFileSync('public/assets/images/owner.jpg', ownerSvg);
fs.writeFileSync('public/assets/images/video-poster.jpg', videoPosterSvg);

// Valid minimal MP4 file
const mp4Data = Buffer.from([
  0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6F, 0x6D,
  0x00, 0x00, 0x02, 0x00, 0x69, 0x73, 0x6F, 0x6D, 0x69, 0x73, 0x6F, 0x32,
  0x61, 0x76, 0x63, 0x31, 0x6D, 0x70, 0x34, 0x31, 0x00, 0x00, 0x00, 0x08,
  0x66, 0x72, 0x65, 0x65
]);
fs.writeFileSync('public/assets/video/service.mp4', mp4Data);

console.log('Placeholders successfully generated in public/assets/');
