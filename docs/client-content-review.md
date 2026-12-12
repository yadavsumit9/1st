# HappiMe — Internal Client Content & Regulatory Review Document

> **INTERNAL REVIEW DOCUMENT — DO NOT IMPORT INTO PUBLIC FRONTEND BUNDLE**
>
> This document archives the client's original proposed product ingredient statements and benefit claims verbatim for internal legal, FSSAI regulatory, and formulation verification prior to public launch. None of the unverified health or physiological claims below are published on the public HappiMe website.

---

## 1. Regulatory & Publication Status Summary

| Area | Current Status | Public Website Treatment |
| :--- | :--- | :--- |
| Product Names & Category (`Happy Calm Bites`, `Happy Period Bites`, Dark Chocolate Bites) | Confirmed by client | Published in English & Hindi |
| 4 Ingredient Highlights per Product (Calm: Dark Chocolate, Blended Magnesium, Blended Calcium, Sodium & Potassium; Period: Dark Chocolate, Blended Magnesium, Sodium & Potassium, Blended Iron) | Provided by client as ingredient highlights (not complete legal ingredient declaration) | Published factually as ingredient highlights without unverified health promises or invented quantities |
| Client-Proposed Physiological / Health / Wellness Claims (8 statements below) | **UNVERIFIED — Held for FSSAI / Legal Substantiation** | **WITHHELD from public UI, SEO, meta tags, alt text, and structured data** |
| Complete FSSAI Legal Ingredient Declaration (descending order by weight) | Pending final packaging confirmation | Explicitly disclosed as pending final packaging confirmation |
| Nutritional Facts Panel (per serving & per 100 g) | Pending laboratory / packaging confirmation | Explicitly disclosed as pending verification |
| Pack Specifications (net weight, pieces per pack, serving size, allergens, shelf life, storage temperature, FSSAI license number) | Pending final packaging approval | Explicitly disclosed as pending packaging approval |
| Final Approved INR Retail Pricing | Preview INR pricing active (`pricingApproved: false`) | Marked honestly as preview pricing with live checkout disabled |

---

## 2. Latest Client Handwritten Ingredient Content (Client-Review Version) — Product 01: Happy Calm Bites

Implemented verbatim in the internal client-review preview (`src/data/clientIngredientHighlights.ts`, `ACTIVE_INGREDIENT_CONTENT_MODE = 'client-review'`). Retained neutral verified-public copy remains preserved side-by-side in `VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS` for public release prior to regulatory clearance.

1. **01 — Dark-chocolate - cocoa**
   > *"rich in polyphenols and minerals which support brain function."*
   - **Review Status:** Client-review preview only — proposed brain-function / polyphenol claim requires verified cocoa/polyphenol quantities, formulation substantiation, and FSSAI food-advertising clearance before public launch.

2. **02 — Blended Magnesium**
   > *"Mg helps to calm overactive nerve signaling & protects brain cells from overstimulation"*
   - **Review Status:** Client-review preview only — proposed neurological / nerve-signaling claim requires verified magnesium form, exact mg per serving (% RDA), scientific substantiation, and FSSAI regulatory clearance before public launch.

3. **03 — Blended Calcium**
   > *"helps to control nerve excitability."*
   - **Review Status:** Client-review preview only — proposed physiological nerve-excitability claim requires verified calcium form, quantity per serving (% RDA), and FSSAI clearance before public launch.

4. **04 — Blended Sodium & Potassium**
   > *"Generates & relets nerve signals in brain."*
   - **TRANSCRIPTION UNCERTAINTY (ACTION REQUIRED):** The handwritten word **`relets`** is unclear and may have been intended as **`relays`**. Preserved verbatim in this internal client-review preview; obtain explicit client confirmation before editing or publishing.
   - **Review Status:** Client-review preview only — proposed neurological claim requires verified electrolyte quantities and FSSAI regulatory clearance before public launch.

---

## 3. Latest Client Handwritten Ingredient Content (Client-Review Version) — Product 02: Happy Period Bites

Implemented verbatim in the internal client-review preview (`src/data/clientIngredientHighlights.ts`).

1. **01 — Dark chocolate**
   > *"helps in muscle relaxation, reduce inflammation & circulation"*
   - **Review Status:** Client-review preview only — proposed muscle-relaxation, anti-inflammatory, and circulation claims require formulation substantiation and FSSAI Advertising & Claims regulatory review before public commercial publication.

2. **02 — Blended Magnesium**
   > *"helps to relax uterine muscles, easing premenstrual symptoms."*
   - **Review Status:** Client-review preview only — proposed uterine-muscle relaxation and premenstrual symptom claim enters therapeutic/physiological claim territory and requires formal scientific substantiation and regulatory clearance before public launch.

3. **03 — Blended Sodium & Potassium**
   > *"Helps to regulate uterine contractions and relaxations & hormone signaling."*
   - **Review Status:** Client-review preview only — proposed uterine-contraction and hormone-signaling claim requires verified electrolyte quantities, substantiation, and regulatory clearance before public launch.

4. **04 — Blended Iron**
   > *"Helps to maintain cycle regularity and hormone balance."*
   - **Review Status:** Client-review preview only — proposed menstrual-cycle and hormone-balance claim requires verified iron compound, per-serving % RDA, substantiation, and FSSAI regulatory clearance before public launch.

---

## 4. Archived Client Handwritten Manifesto Directions — "About HappiMe / The HappiMe Difference"

The client supplied a handwritten document outlining four core positioning directions for the About HappiMe section. All four original directions are preserved here verbatim strictly for internal legal, formulation, and FSSAI substantiation review — **none of the unverified health, non-addiction, deficiency-correction, or certification-endorsement claims below are published on the public website**:

1. **Direction 01 — Everyday**
   > *"Everyday."*
   - **Public Website Treatment (Approved):** *"01 — Little Everyday Moments: Happiness doesn't always need a big occasion. HappiMe is created for the little moments you make for yourself."*
   - **Review Notes:** Framed around everyday enjoyment and brand experience without prescribing mandatory daily dosage or invented serving schedules.

2. **Direction 02 — Made from dark chocolate, including the effects of chocolate on health**
   > *"Made from dark chocolate, including the effects of chocolate on health."*
   - **Public Website Treatment (Approved):** *"02 — Made with Dark Chocolate: Discover the rich taste of cocoa in delicious dark chocolate bites, created for moments worth enjoying."*
   - **Review Status:** **Held for Substantiation** — general or specific health effects of dark chocolate (flavanol content, cardiovascular/cognitive/mood claims) require verified cocoa solids %, laboratory flavanol data, and FSSAI Advertising & Claims clearance before publication.

3. **Direction 03 — Non-habitual & micronutrient deficiency positioning**
   > *"Non-habitual, with the explanation that ingredients in Calm Bites and Period Bites are intended to address micronutrient deficiencies."*
   - **Public Website Treatment (Approved):** *"03 — Thoughtfully Selected Minerals: Happy Calm Bites and Happy Period Bites bring together dark chocolate and their own selected mineral blends."* (Pairing confirmed Calm Bites minerals — magnesium, calcium, sodium, potassium — and Period Bites minerals — magnesium, sodium, potassium, iron.)
   - **Review Status:** **Held for Substantiation** — claiming a food product is "non-habitual / non-addictive" or "addresses / corrects micronutrient deficiencies" constitutes a health/nutrition/disease-risk claim under FSSAI regulations and cannot be substantiated merely by the presence of mineral ingredients. Requires exact per-serving mineral dosages (% RDA), clinical/regulatory review, and approved claim wording.

4. **Direction 04 — FSSAI certified**
   > *"FSSAI certified."*
   - **Public Website Treatment (Approved):** *"04 — Food Quality & Transparency: Discover what goes into your HappiMe Bites through clear ingredient and product information."* (Linked directly to the verified product-information area.)
   - **Review Status:** **Held Pending License Verification** — an FSSAI registration/license is a mandatory legal food-business license, not a promotional "certification" or clinical endorsement. Once the client supplies the verified 14-digit FSSAI license number and legal entity details, factual licensing details will be displayed in the standard product-information/footer disclosure area without promotional endorsement seals.

---

## 5. Required Pre-Launch Blockers Before Publishing Claims or Enabling Live Checkout

Before removing preview disclosures, enabling checkout, or publishing any nutrient/health claims on the live Indian storefront, the client must supply and sign off on:

1. **Complete Legal Ingredient List** for both Happy Calm Bites and Happy Period Bites (all ingredients, cocoa solids, sweeteners, emulsifiers, flavourings, and exact mineral compounds in descending order by weight as per FSSAI Labelling and Display Regulations).
2. **Exact Mineral Forms & Quantities** (mg / mcg per serving and % Recommended Dietary Allowance under ICMR-NIN / FSSAI guidelines).
3. **Lab-Verified Nutritional Information Panel** (Energy, Protein, Carbohydrate, Total Sugars, Added Sugars, Total Fat, Saturated Fat, Trans Fat, Sodium, plus declared minerals per serving and per 100 g).
4. **Allergen Declarations** (e.g., milk, soy, tree nuts, or shared-facility notices).
5. **Pack & Storage Specifications** (net weight in grams, piece count per jar/pack, recommended serving size, shelf life / best-before duration, storage temperature guidance).
6. **FSSAI Registration / License Details** (FSSAI logo, 14-digit license number, manufacturer/marketer legal entity address, customer care details, batch/MRP compliance).
7. **Formal Regulatory / Legal Sign-Off** on any approved consumer-facing benefit wording under the Food Safety and Standards (Advertising and Claims) Regulations.
8. **Final Approved INR Retail Pricing** and payment/shipping gateway integration.
