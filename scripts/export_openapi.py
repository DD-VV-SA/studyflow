"""Выгружает спецификацию OpenAPI из приложения в docs/openapi.json.

Запуск из корня проекта: python scripts/export_openapi.py
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.main import app  # noqa: E402  (импорт после настройки пути)

target = ROOT / "docs" / "openapi.json"
target.write_text(json.dumps(app.openapi(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Спецификация записана в {target.relative_to(ROOT)}")
