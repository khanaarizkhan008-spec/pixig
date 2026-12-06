# Pixig — Visual Provenance & Pixel-Signature Ledger

**Pixig** is an invisible image provenance and pixel-signature ledger built for AI platforms, creative studios, and compliance-conscious builders. It embeds a **100-bit BCH-protected binary payload** directly into the spatial-frequency pixel blocks of an image so origin metadata survives WhatsApp compression, social media re-uploads, and mobile screenshots—where standard EXIF and C2PA headers are stripped.

---

## Core Capabilities

1. **AI Bit Changer (Pixel-Domain Encoder):**
   - Modulates subtle luminance/blue-channel differentials across `8×8` spatial blocks (`>41.5 dB PSNR`, visually imperceptible).
   - Packs a deterministic **100-bit soft-binding payload** (`16b Magic Header 0xACF1` + `4b Origin Flag` + `12b Tenant ID` + `48b Hex Asset Key` + `20b Error-Correction Parity`).
   - Generates a **20x amplified bit-delta heatmap** and a 64-bit perceptual difference hash (`dHash`).
2. **Forensic Checker (Compression-Resilient Verifier):**
   - Performs a 64-phase `(dx, dy)` `8×8` grid alignment search to decode watermarks even after mobile screenshot crops (`4%+`) and lossy JPEG re-encoding (`Q=62`).
   - Queries the cloud ledger via the recovered 48-bit hex key (`0x9e8a71b2d5cf`).
   - Inspects container headers (EXIF, PNG chunks, C2PA Content Credentials) and computes perceptual hash (`dHash`) similarity to flag visual edits or crops.
3. **3-Step Developer Onboarding & Quota Engine:**
   - **Step 1 (`/register`):** Register an AI application (`AI Image Generator`, `Photo Editor`, `ComfyUI Node`, etc.) or sign in with the built-in **Sample Pixig AI (v1.0)** demo account.
   - **Step 2 (`/welcome`):** Choose a usage tier (**Free: 20 images/day**, **Starter: 5,000/mo**, **Growth: 30,000/mo**, or **Scale: 150,000+/mo**).
   - **Step 3 (`/endpoint`):** Unlock a dedicated `POST /api/v1/apps/{app_slug}/encode` endpoint link, `pxg_live_...` Bearer Auth Code, and 12-bit Tenant ID.
4. **Regulatory Compliance Alignment:**
   - Built to support persistent unique identifier and public verification requirements under **India IT Amendment Rules 2026** and **EU AI Act Article 50**.

---

## Repository Structure

```text
pixig/
├── frontend/                        # Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui
│   ├── app/
│   │   ├── layout.tsx               # Global obsidian theme, Navbar, Footer & metadata
│   │   ├── page.tsx                 # Route 1: 3D WorkWallHero landing page
│   │   ├── engine/page.tsx          # Route 2: AI Bit Changer (Main) & Forensic Checker
│   │   ├── how-it-works/page.tsx    # Route 3: Technical architecture & 100-bit breakdown
│   │   ├── pricing/page.tsx         # Route 4: InkOrbitPricing tiers & FAQ accordion
│   │   ├── register/page.tsx        # Onboarding Step 1: Sign In / Register AI App
│   │   ├── welcome/page.tsx         # Onboarding Step 2: Welcome & Package Selection
│   │   ├── endpoint/page.tsx        # Onboarding Step 3: Reveal Endpoint Link & Auth Code
│   │   ├── privacy/page.tsx         # Zero raw-image retention & DPDP/GDPR policy
│   │   ├── terms/page.tsx           # Terms of Service
│   │   └── compliance/page.tsx      # India IT Rules 2026 & EU AI Act Art 50 details
│   ├── components/
│   │   ├── navbar.tsx               # Sticky glassmorphic top nav with Pixig SVG monogram
│   │   ├── footer.tsx               # Global 4-column footer
│   │   └── ui/
│   │       ├── work-wall-hero.tsx   # Interactive 3D cylindrical card wall hero
│   │       └── ink-orbit-pricing.tsx# Animated monthly/yearly pricing component
│   └── public/
│       ├── pixig-icon.png           # Square monochrome P monogram icon
│       └── pixig-og.png             # Full monochrome wordmark preview
│
└── backend/                         # Python 3.11+ FastAPI + SQLAlchemy + NumPy
    ├── app/
    │   ├── main.py                  # FastAPI app, CORS, lifespan & demo seeding
    │   ├── config.py                # Environment configuration
    │   ├── database.py              # SQLite / PostgreSQL SQLAlchemy engine
    │   ├── models.py                # ProvenanceRecord & DeveloperApp ORM models
    │   ├── schemas.py               # Pydantic v2 request/response contracts
    │   ├── services/
    │   │   ├── bit_packet.py        # 100-bit binary packer/unpacker + CRC-20 parity
    │   │   ├── watermark_engine.py  # Spatial-frequency encoder/decoder & PSNR/heatmap
    │   │   ├── forensics.py         # C2PA/EXIF scanner & ImageHash dHash similarity
    │   │   └── usage_limiter.py     # Atomic daily/monthly quota & burst rate limiter
    │   └── api/
    │       └── routes.py            # /encode, /verify, /simulate-forward, /auth, /ledger
    ├── tests/
    │   └── test_e2e_audit.py        # Round-trip compression survival & quota test suite
    ├── requirements.txt
    ├── .env.example
    └── Dockerfile
```

---

## 100-Bit Binary Packet Layout

Every watermarked image carries an identical **100-bit payload** tiled across `8×8` spatial pixel blocks:

| Bit Range | Width | Field | Description |
| :--- | :--- | :--- | :--- |
| `0..15` | `16 bits` | **Magic Sync Header** | Fixed `0xACF1` (`1010110011110001`) for grid phase lock |
| `16..19` | `4 bits` | **Origin Flag** | `0001` AI-Generated, `0010` AI-Edited, `0011` Verified Capture |
| `20..31` | `12 bits` | **Tenant ID** | Unique developer/platform identifier (`0`–`4095`) |
| `32..79` | `48 bits` | **Soft-Binding Key** | 12-hex-character cloud lookup ID (e.g. `0x9e8a71b2d5cf`) |
| `80..99` | `20 bits` | **Error Correction** | 20-bit CRC parity checksum over bits `0..79` |

---

## Local Development Setup

### 1. Start the FastAPI Backend (`port 8000`)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env

# Run automated round-trip survival & quota tests
pytest -v

# Start the API server
uvicorn app.main:app --reload --port 8000
```

The backend automatically initializes `pixig.db` and seeds the built-in demo model **Sample Pixig AI (v1.0)** (`app_slug: "sample-pixig-ai"`, `tenant_code: 2159`, `hex_key: "0x9e8a71b2d5cf"`).

### 2. Start the Next.js Frontend (`port 3000`)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

For Windows PowerShell, use `Copy-Item .env.example .env.local`.

Open `http://localhost:3000` in your browser.

---

## API Reference

### Embed a 100-Bit Signature (`AI Bit Changer`)
```bash
curl -X POST http://localhost:8000/api/v1/apps/sample-pixig-ai/encode \
  -H "Authorization: Bearer pxg_live_sample_pixig_9e8a71b2d5cf" \
  -F "file=@generated.png" \
  -F "origin_type=AI-Generated" \
  -F "strength=1.0"
```

### Verify a Screenshot or Social Forward (`Checker`)
```bash
curl -X POST http://localhost:8000/api/v1/verify \
  -F "file=@whatsapp_forward.jpg"
```

### Key Endpoints
- `POST /api/v1/apps/{app_slug}/encode` — Embeds 100-bit watermark, records provenance, and enforces tier quotas (`X-RateLimit-Remaining`).
- `POST /api/v1/verify` — Extracts 100-bit signature, checks C2PA/EXIF headers, compares `dHash` similarity, and returns ledger metadata (always free).
- `POST /api/v1/simulate-forward` — Applies a `4%` mobile screenshot crop, strips metadata, and re-encodes at `JPEG Q=62` for survival testing.
- `POST /api/v1/auth/register` & `POST /api/v1/apps/{app_slug}/select-plan` — Provisions developer apps, quotas, and `pxg_live_...` API keys.
- `GET /api/v1/ledger` — Queries recorded soft-binding provenance entries.

---

## Pricing & Quota Tiers

| Plan | Price | Encode Quota (`/encode`) | Checker (`/verify`) | Burst & Max File |
| :--- | :--- | :--- | :--- | :--- |
| **Free** | `$0 / mo` | **20 images / day** (24h reset) | Unlimited | 5 req/min • 5 MB |
| **Starter** | `$19 / mo` | **5,000 images / month** | Unlimited | 30 req/min • 15 MB |
| **Growth** | `$79 / mo` | **30,000 images / month** | Unlimited + White-Label | 120 req/min • 25 MB |
| **Scale** | `Custom` | **150,000+ images / month** | Unlimited + SLA / VPC | 500 req/min • 50 MB |

---

## Privacy & Data Handling

Pixig processes uploaded images strictly in volatile memory and discards raw pixel buffers immediately after encoding or verification. Only the non-reversible **48-bit hex lookup key**, **64-bit perceptual hash (`dHash`)**, registered AI tool metadata, and UTC timestamp are stored in the provenance ledger.
