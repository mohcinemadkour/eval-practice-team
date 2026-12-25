"""Load model traces from JSONL files."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class Trace:
    id: str
    input: Any
    output: Any
    metadata: dict[str, Any] = field(default_factory=dict)


def load_jsonl(path: str | Path) -> list[Trace]:
    """Read one trace per line. Blank lines are skipped.

    A missing ``id`` becomes ``line-<n>`` (n is the 1-based line number).
    Malformed JSON, or a line that is not a JSON object, raises ValueError naming the line.
    """
    traces: list[Trace] = []
    with open(path, encoding="utf-8") as f:
        for n, raw in enumerate(f, start=1):
            if not raw.strip():
                continue
            try:
                row = json.loads(raw)
            except json.JSONDecodeError as e:
                raise ValueError(f"line {n}: invalid JSON ({e.msg})") from e
            if not isinstance(row, dict):
                raise ValueError(f"line {n}: expected a JSON object")  # noqa: TRY004
            traces.append(
                Trace(
                    id=str(row["id"]) if row.get("id") is not None else f"line-{n}",
                    input=row.get("input"),
                    output=row.get("output"),
                    metadata=row.get("metadata") or {},
                )
            )
    return traces
