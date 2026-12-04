# Photo delivery assets

The landing page now uses the user-supplied `hero-consultation.webp` and `arrival-care-support.webp`, renamed from “Collaborative Consultation in a Sunlit Clinic.webp” and “Warm Airport Welcome and Assistance.webp”. These depict illustrative care/travel scenarios. The prior photographs below remain as compatibility fallbacks. See [ASSET-GUIDE.md](ASSET-GUIDE.md) for the new destination and procedure artwork requirements.

The four `.webp` files in this directory are optimized delivery encodings of the existing repository photographs with matching `.jpg` basenames. The photography and JPEG originals are retained. Encodings use Sharp, WebP quality 80, a maximum width of 1200 pixels, no enlargement, and the original aspect ratio.

- `hero-care-hub.webp` ← `hero-care-hub.jpg`
- `concierge-arrival.webp` ← `concierge-arrival.jpg`
- `hospital-atrium.webp` ← `hospital-atrium.jpg`
- `teleconsult-doctor.webp` ← `teleconsult-doctor.jpg`

These external clinical/architectural fallback URLs were verified to return HTTP 200 and JPEG image data on 4 December 2026:

- Hospital: `https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?q=80&w=1200&auto=format&fit=crop` (1200×817).
- Consultation: `https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=1200&auto=format&fit=crop` (1200×800).

Fallback photographs are delivered from Unsplash and have not replaced the repository photographs. See the [Unsplash License](https://unsplash.com/license).

The six destination illustrations were supplied by the user and renamed to `destinations/delhi.webp`, `gurgaon.webp`, `mumbai.webp`, `chennai.webp`, `bangalore.webp` and `hyderabad.webp`. They depict city landmarks and are not images of hospitals.

The eight procedure illustrations were supplied by the user and renamed to the filenames listed in `ASSET-GUIDE.md`. They are visual navigation icons, not diagnostic illustrations or clinical recommendations.
