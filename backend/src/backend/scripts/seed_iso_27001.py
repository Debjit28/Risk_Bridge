import json
from pathlib import Path

from backend.core.database import SessionLocal
from backend.models.control import Control
from backend.models.framework import Framework

FRAMEWORK_NAME = "ISO/IEC 27001"
FRAMEWORK_VERSION = "2022"
FRAMEWORK_DESCRIPTION = (
    "ISO/IEC 27001:2022 Annex A controls. "
    "Third-party summarized dataset; not official ISO normative text."
)

THEME_CATEGORIES = {
    "organizational": "ORGANIZATIONAL",
    "people": "PEOPLE",
    "physical": "PHYSICAL",
    "technological": "TECHNOLOGICAL",
}

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "iso-27001-annex-a.json"


def seed_iso_27001(db) -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"ISO dataset not found: {DATA_PATH}")

    with DATA_PATH.open(encoding="utf-8") as f:
        rows = json.load(f)

    # Fail loudly instead of partially seeding a wrong/changed dataset.
    if len(rows) != 93:
        raise ValueError(f"Expected 93 ISO controls, found {len(rows)}")
    codes = [row["control"] for row in rows]
    if len(set(codes)) != len(codes):
        raise ValueError("Duplicate ISO control IDs in dataset")
    unknown_themes = {row["theme"] for row in rows} - THEME_CATEGORIES.keys()
    if unknown_themes:
        raise ValueError(f"Unknown ISO themes: {sorted(unknown_themes)}")

    framework = (
        db.query(Framework)
        .filter(
            Framework.name == FRAMEWORK_NAME,
            Framework.version == FRAMEWORK_VERSION,
        )
        .first()
    )
    if framework is None:
        framework = Framework(
            name=FRAMEWORK_NAME,
            version=FRAMEWORK_VERSION,
            description=FRAMEWORK_DESCRIPTION,
        )
        db.add(framework)
        db.flush()
        print(f"[+] Created Framework: {framework.name} v{framework.version}")
    else:
        print(f"[*] Found existing Framework: {framework.name} v{framework.version}")

    inserted_count = 0
    updated_count = 0

    for row in rows:
        code = row["control"]
        category = THEME_CATEGORIES[row["theme"]]
        title = f"{category.title()} ({code})"
        description = (
            "Third-party summary (not official ISO normative text): "
            + row["summary"].strip()
            + "\n\nExample evidence (third-party): "
            + "; ".join(item.strip() for item in row["evidence"])
        )

        control = (
            db.query(Control)
            .filter(
                Control.framework_id == framework.id,
                Control.control_code == code,
            )
            .first()
        )
        if control is None:
            db.add(
                Control(
                    framework_id=framework.id,
                    control_code=code,
                    category=category,
                    title=title,
                    description=description,
                )
            )
            inserted_count += 1
        else:
            control.category = category
            control.title = title
            control.description = description
            updated_count += 1

    db.commit()
    print(
        f"[✓] ISO seeding completed: {inserted_count} controls inserted, "
        f"{updated_count} controls updated."
    )


def main() -> None:
    print("==================================================")
    print(" RiskBridge - Third-party ISO/IEC 27001:2022 Seeder")
    print("==================================================")
    db = SessionLocal()
    try:
        seed_iso_27001(db)
    except Exception as exc:
        db.rollback()
        print(f"[!] Database error occurred: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
