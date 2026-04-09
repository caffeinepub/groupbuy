# GroupBuy — Deployment Guide

Practical checklist for operators deploying GroupBuy for the first time.

---

## Overview

GroupBuy is a single-community group-buying platform. One deployment = one community. It runs as a canister on the Internet Computer (ICP), hosted through the Caffeine platform. There is no traditional server or database — all state lives inside the canister's memory.

---

## Prerequisites

Before you deploy, make sure you have:

- [ ] A **Caffeine account** — sign up at [caffeine.ai](https://caffeine.ai)
- [ ] An **Internet Identity** — used to sign in to both Caffeine and the app itself
- [ ] A **seed data JSON file** — suppliers and products you want pre-loaded (see format below)
- [ ] The **app URL** from Caffeine after deployment — you will share this with participants

---

## Deploying the App

GroupBuy is deployed entirely through the Caffeine UI — no CLI commands or `dfx` required.

1. Log in to [caffeine.ai](https://caffeine.ai)
2. Open your **GroupBuy project**
3. Click **Deploy** (or **Publish**, depending on your plan)
4. Wait for the build and deployment to complete — you will see a live app URL when done
5. Open the app URL to verify the app loads

---

## First-Time Setup Checklist

Complete these steps in order the first time you open the deployed app.

### 1 — Sign in and become admin

- [ ] Open the app URL
- [ ] Click **Sign In** and authenticate with your Internet Identity
- [ ] Complete the profile form (name, email, phone)
- [ ] **The first user to sign in is automatically assigned the Admin role** — this is you

### 2 — Import seed data

- [ ] In the app, go to **Admin → Import Data**
- [ ] Paste or upload your suppliers JSON and click **Import Suppliers**
- [ ] Paste or upload your products JSON and click **Import Products**
- [ ] Verify imported records appear under **Admin → Suppliers** and **Admin → Products**
- [ ] Check that pricing, unit measures, and package counts look correct

### 3 — Create a test order

- [ ] Go to **Admin → Orders → New Order**
- [ ] Select a supplier, give the order a description (e.g. "Test Order May 2026"), set a closing date
- [ ] Save — the order is now visible to all signed-in users

### 4 — Verify the ordering flow

- [ ] Sign in as a second user (use a different Internet Identity or ask someone to test with you)
- [ ] The second user should land on the open orders list
- [ ] Open the test order, browse the product catalog, add a product to the cart
- [ ] Verify the item appears under **My Order Share** with the correct line total
- [ ] Back in the admin account, confirm the item appears in the order details

### 5 — Ready to go live

- [ ] Delete or close the test order if it was only for verification
- [ ] Share the app URL with your community participants

---

## Seed Data JSON Format

Use this template when preparing your import files.

### Suppliers

```json
[
  {
    "name": "Warbro Kvarn",
    "website": "https://warbro.se",
    "order_terms": "Minimum order 500 SEK. Delivery within 5 business days.",
    "description": "Organic grain mill supplying flour and whole grains."
  },
  {
    "name": "Another Supplier",
    "website": null,
    "order_terms": null,
    "description": null
  }
]
```

**Field notes:**
- `name` — required
- `website`, `order_terms`, `description` — optional; use `null` if not applicable

---

### Products

```json
[
  {
    "supplier_id": 1,
    "article_number": "WK-001",
    "name": "Wheat Flour 20 kg",
    "brand": "Warbro",
    "product_group": "Flour",
    "units_per_package": 1,
    "unit_splittable": true,
    "unit_volume_weight": 20.0,
    "unit_measure": "kg",
    "price_per_unit_excl_tax": 180.0,
    "tax_rate": 0.12,
    "product_url": "https://warbro.se/wheat-flour",
    "image_url": null,
    "unavailable": false
  },
  {
    "supplier_id": 1,
    "article_number": "WK-002",
    "name": "Rye Flour 2 kg",
    "brand": "Warbro",
    "product_group": "Flour",
    "units_per_package": 6,
    "unit_splittable": false,
    "unit_volume_weight": 2.0,
    "unit_measure": "kg",
    "price_per_unit_excl_tax": 42.0,
    "tax_rate": 0.12,
    "product_url": null,
    "image_url": null,
    "unavailable": false
  },
  {
    "supplier_id": 1,
    "article_number": "WK-003",
    "name": "Olive Oil 0.75 l",
    "brand": null,
    "product_group": "Oil",
    "units_per_package": 1,
    "unit_splittable": false,
    "unit_volume_weight": 0.75,
    "unit_measure": "l",
    "price_per_unit_excl_tax": 95.0,
    "tax_rate": 0.25,
    "product_url": null,
    "image_url": null,
    "unavailable": false
  }
]
```

**Field notes:**
- `supplier_id` — must match the ID assigned after supplier import (check Admin → Suppliers)
- `units_per_package` — how many units are in one wholesale case; `1` means sold individually
- `unit_splittable` — `true` only when `units_per_package = 1`; allows fractional ordering (e.g. 0.5 bags)
- `unit_volume_weight` — the weight or volume of one unit
- `unit_measure` — one of: `pcs`, `kg`, `g`, `l`, `ml`, `cl`
- `tax_rate` — decimal (e.g. `0.12` = 12%, `0.25` = 25%)
- `unavailable` — set to `true` to hide a product from the catalog without deleting it

---

## Rollback Notes

> **Important:** There is no traditional database rollback on ICP.

State is stored directly in canister memory. Once data is imported and the app is in use, changes are permanent unless you manually delete records through the admin UI.

To reduce risk:

1. **Import and verify before sharing the app URL** — test the full ordering flow with a dummy order first
2. **Delete test data** — remove test orders, suppliers, or products before going live
3. **Canister upgrades** — if a new version of the app is deployed via Caffeine, state is preserved automatically; no migration step is needed
4. **In case of a bad import** — you can delete suppliers and products one by one from Admin → Suppliers / Admin → Products; there is no bulk-delete

---

## Support

| Issue | Contact |
|-------|---------|
| App not loading, deployment error, billing | [Caffeine support](https://caffeine.ai) |
| Internet Identity login problems | [Caffeine support](https://caffeine.ai) |
| Internet Computer infrastructure | Operated by DFINITY — but for app support, always start with Caffeine |

---

*This guide covers v1 — single-community deployment, no payment processing, no multi-community support.*
