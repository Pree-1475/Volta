#!/usr/bin/env python3
import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

DOCX_PATH = Path("Kushals_Catalogue_Organized (1).docx")
OUT_DIR = Path("apps/api/seed-assets/kushals")
MEDIA_DIR = OUT_DIR / "media"

NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}

def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "item"

def parse_price_paise(text: str) -> int:
    # A product without a price in the catalogue must stop the import: never invent one.
    m = re.search(r"₹\s*([\d,]+)", text)
    if not m:
        raise ValueError(f"No price in catalogue entry: {text[:80]!r}")
    return int(m.group(1).replace(",", "")) * 100

def main():
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(DOCX_PATH) as z:
        rels_xml = ET.fromstring(z.read("word/_rels/document.xml.rels"))
        rid_to_target = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_xml.findall("rel:Relationship", NS)}

        doc_xml = ET.fromstring(z.read("word/document.xml"))
        body = doc_xml.find("w:body", NS)

        cat_to_collection = {}
        current_collection = "General"
        for child in list(body)[:115]:
            if child.tag.endswith("}p"):
                txt = " ".join(t.text for t in child.findall(".//w:t", NS) if t.text).strip()
                m_col = re.match(r"^(.+?Collection)\s+\([\d,]+\s+products\)", txt)
                if m_col:
                    current_collection = m_col.group(1).strip()
                else:
                    m_cat = re.match(r"^(.+?)\s+\d+\s+\d+$", txt)
                    if m_cat and not txt.startswith("Contents"):
                        cat_to_collection[m_cat.group(1).strip()] = current_collection

        collections = {}
        categories = {}
        products = []
        seen_slugs = set()
        extracted_media = set()

        for child in list(body):
            if not child.tag.endswith("}tbl"):
                continue
            tbl_text = " ".join(t.text for t in child.findall(".//w:t", NS) if t.text)
            if "₹" not in tbl_text and "Design No" not in tbl_text:
                continue

            for tr in child.findall("w:tr", NS):
                for tc in tr.findall("w:tc", NS):
                    blips = tc.findall(".//a:blip", NS)
                    if not blips:
                        continue
                    rid = blips[0].attrib.get(f"{{{NS['r']}}}embed")
                    target = rid_to_target.get(rid, "")
                    if not target:
                        continue
                    media_zip_path = f"word/{target}" if not target.startswith("word/") else target
                    media_filename = os.path.basename(media_zip_path)
                    if media_filename not in extracted_media:
                        out_media_path = MEDIA_DIR / media_filename
                        if not out_media_path.exists():
                            with z.open(media_zip_path) as src, open(out_media_path, "wb") as dst:
                                dst.write(src.read())
                        extracted_media.add(media_filename)

                    paras = [
                        "".join(t.text for t in p.findall(".//w:t", NS) if t.text).strip()
                        for p in tc.findall(".//w:p", NS)
                    ]
                    lines = [ln for ln in paras if ln]
                    if not lines:
                        continue

                    cat_name = "Jewellery"
                    name = lines[0]
                    if lines[0].startswith("#"):
                        m_cat_hdr = re.match(r"^#\d+\s+(.+)$", lines[0])
                        if m_cat_hdr:
                            cat_name = m_cat_hdr.group(1).title()
                        if len(lines) > 1:
                            name = lines[1]

                    # After the price, the cell lists specs as label / value lines, ending with the product URL.
                    price_at = next((i for i, ln in enumerate(lines) if ln.startswith("₹")), None)
                    if price_at is None:
                        raise ValueError(f"No price in catalogue entry: {lines[:3]!r}")  # never invent one
                    price_paise = parse_price_paise(lines[price_at])
                    spec_lines = lines[price_at + 1:]
                    if "Product URL" in spec_lines:
                        spec_lines = spec_lines[:spec_lines.index("Product URL")]
                    full_text = "\n".join(lines)
                    design_m = re.search(r"Design No\s+([A-Za-z0-9-]+)", full_text)
                    sku = design_m.group(1) if design_m else ""
                    weight_m = re.search(r"Weight\s+(\d+)\s*g", full_text)
                    weight_g = int(weight_m.group(1)) if weight_m else None
                    material_m = re.search(r"Base Metal\s+([^\n]+)", full_text)
                    material = material_m.group(1).strip() if material_m else ""  # not in the catalogue: leave it blank
                    if material not in ("Copper Alloy", "92.5 Silver"):
                        material = ""  # the document cuts some cells short ("Co", "92.5 Silve"); a cut-off value is not data
                    # A few cells run a value into the next label on one line; their descriptions stay blank rather than guessed.
                    regular = len(spec_lines) % 2 == 0 and spec_lines[:1] == ["Design No"]
                    specs = dict(zip(spec_lines[0::2], spec_lines[1::2])) if regular else {}

                    col_name = cat_to_collection.get(cat_name, "Vesenti's Collection")
                    col_slug = slugify(col_name)
                    cat_slug = slugify(cat_name)

                    if col_slug not in collections:
                        collections[col_slug] = {"slug": col_slug, "title": col_name}
                    if cat_slug not in categories:
                        categories[cat_slug] = {"slug": cat_slug, "name": cat_name, "collectionSlug": col_slug}

                    base_slug = slugify(f"{name}-{sku}" if sku else name)
                    slug = base_slug
                    idx = 2
                    while slug in seen_slugs:
                        slug = f"{base_slug}-{idx}"
                        idx += 1
                    seen_slugs.add(slug)

                    # Everything the catalogue says about the piece, except what has its own field (design number, metal).
                    description = " · ".join(f"{k}: {v}" for k, v in specs.items() if k not in ("Design No", "Base Metal"))

                    products.append({
                        "slug": slug,
                        "name": name,
                        "categorySlug": cat_slug,
                        "collectionSlug": col_slug,
                        "pricePaise": price_paise,
                        "sku": sku,
                        "weightG": weight_g,
                        "material": material,
                        "description": description,
                        "imageFile": media_filename,
                    })

        with open(OUT_DIR / "catalogue.json", "w") as f:
            json.dump({
                "collections": list(collections.values()),
                "categories": list(categories.values()),
                "products": products,
            }, f, indent=2)

        print(f"Extracted {len(collections)} collections, {len(categories)} categories, {len(products)} products, {len(extracted_media)} images.")

if __name__ == "__main__":
    main()
