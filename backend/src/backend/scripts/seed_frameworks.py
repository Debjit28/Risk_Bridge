import json
from pathlib import Path

from backend.core.database import SessionLocal
from backend.models.control import Control
from backend.models.framework import Framework

# Official NIST CSF 2.0 Functions
FUNCTION_MAP = {
    "GV": "GOVERN",
    "ID": "IDENTIFY",
    "PR": "PROTECT",
    "DE": "DETECT",
    "RS": "RESPOND",
    "RC": "RECOVER",
}


def seed_nist_csf(db) -> None:
    data_path = Path(__file__).resolve().parent.parent / "data" / "csf-export.json"

    if not data_path.exists():
        print(f"[!] Error: {data_path} not found.")
        return

    with open(data_path, "r", encoding="utf-8") as f:
        export_data = json.load(f)

    elements = export_data.get("response", {}).get("elements", {}).get("elements", [])
    relationships = export_data.get("response", {}).get("elements", {}).get("relationships", [])

    # 1. Collect all withdrawn historical subcategories from withdraw_reason links
    withdrawn_sources = {
        r.get("source_element_identifier")
        for r in relationships
        if r.get("dest_element_identifier", "").startswith("WR-")
    }
    for el in elements:
        if el.get("element_type") == "withdraw_reason":
            ident = el.get("element_identifier", "")
            if ident.startswith("WR-"):
                withdrawn_sources.add(ident[3:])

    # 2. Map Categories for human-readable titles
    category_titles: dict[str, str] = {}
    for el in elements:
        if el.get("element_type") == "category":
            category_titles[el.get("element_identifier", "")] = el.get("title", "")

    # 3. Extract ONLY active NIST CSF 2.0 Subcategories (excluding withdrawn sources)
    current_subcategories: dict[str, dict] = {}
    for el in elements:
        if el.get("element_type") == "subcategory":
            code = el.get("element_identifier", "").strip()
            text = el.get("text", "").strip()

            func_code = code.split(".")[0] if "." in code else ""

            if (
                func_code in FUNCTION_MAP
                and code not in withdrawn_sources
                and not code.startswith("WR-")
                and not text.startswith("Moved")
                and text
            ):
                if code not in current_subcategories:
                    current_subcategories[code] = el

    print(f"[*] Found {len(current_subcategories)} active, current NIST CSF 2.0 subcategories.")

    # 4. Ensure NIST CSF 2.0 Framework exists
    framework = (
        db.query(Framework)
        .filter(Framework.name == "NIST CSF", Framework.version == "2.0")
        .first()
    )

    if not framework:
        framework = Framework(
            name="NIST CSF",
            version="2.0",
            description="National Institute of Standards and Technology Cybersecurity Framework (CSF) 2.0",
        )
        db.add(framework)
        db.flush()
        print(f"[+] Created Framework: {framework.name} v{framework.version}")
    else:
        print(f"[*] Found existing Framework: {framework.name} v{framework.version}")

    # 5. Idempotent Upsert (Insert if new, update if modified)
    inserted_count = 0
    updated_count = 0

    for code, sub in current_subcategories.items():
        desc = sub.get("text", "").strip()
        func_code = code.split(".")[0]
        category_name = FUNCTION_MAP[func_code]

        cat_prefix = code.split("-")[0] if "-" in code else ""
        cat_title = category_titles.get(cat_prefix, "")
        title = f"{cat_title} ({code})" if cat_title else code

        control = (
            db.query(Control)
            .filter(
                Control.framework_id == framework.id,
                Control.control_code == code,
            )
            .first()
        )

        if not control:
            control = Control(
                framework_id=framework.id,
                control_code=code,
                category=category_name,
                title=title,
                description=desc,
            )
            db.add(control)
            inserted_count += 1
        else:
            control.category = category_name
            control.title = title
            control.description = desc
            updated_count += 1

    db.commit()
    print(f"[✓] Seeding completed: {inserted_count} controls inserted, {updated_count} controls updated.")


def main():
    print("==================================================")
    print(" RiskBridge - Official NIST CSF 2.0 Database Seeder")
    print("==================================================")
    db = SessionLocal()
    try:
        seed_nist_csf(db)
    except Exception as e:
        db.rollback()
        print(f"[!] Database error occurred: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()