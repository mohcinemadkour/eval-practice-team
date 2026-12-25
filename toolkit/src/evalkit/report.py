"""Turn failure annotations into a Markdown report."""

from __future__ import annotations

import csv
import json
import re
from collections.abc import Iterable, Iterator, Mapping
from pathlib import Path
from typing import Any, NamedTuple

MAX_EXAMPLES = 2
SHARE_NOTE = (
    "Share is the percentage of annotations. A trace with several failures counts once for each."
)


class Annotation(NamedTuple):
    trace_id: str
    failure_mode: str
    note: str = ""


def load_annotations(path: str | Path) -> list[Annotation]:
    """Read annotations from a ``.csv`` (with a header row) or ``.jsonl`` file.

    ``trace_id`` and ``failure_mode`` are required, ``note`` is optional. A bad line raises
    ValueError naming the line number.
    """
    readers = {".csv": _read_csv, ".jsonl": _read_jsonl}
    reader = readers.get(Path(path).suffix.lower())
    if reader is None:
        raise ValueError(f"expected a .csv or .jsonl file, got {Path(path).name}")
    return [_annotation(row, f"line {n}") for n, row in reader(path)]


def failure_modes(annotations: str | Path | Iterable[Any]) -> str:
    """Return a Markdown report: failure modes by count and share, with example notes.

    ``annotations`` is a CSV or JSONL path, or rows of ``(trace_id, failure_mode, note)``
    as tuples or dicts.
    """
    if isinstance(annotations, (str, Path)):
        rows = load_annotations(annotations)
    else:
        rows = [_annotation(row, f"row {n}") for n, row in enumerate(annotations, start=1)]
    if not rows:
        return "# Failure modes\n\nNo annotations: there is nothing to report yet.\n"

    modes: dict[str, list[Annotation]] = {}
    for row in rows:
        modes.setdefault(row.failure_mode, []).append(row)
    ranked = sorted(modes.items(), key=lambda item: (-len(item[1]), item[0]))

    traces = {row.trace_id for row in rows}
    lines = [
        "# Failure modes",
        "",
        f"{_count(len(rows), 'annotation')} across {_count(len(traces), 'trace')}.",
        "",
        "| Failure mode | Count | Share |",
        "|---|---:|---:|",
    ]
    for mode, found in ranked:
        lines.append(f"| {_escape(mode)} | {len(found)} | {len(found) / len(rows):.1%} |")
    lines += [
        "",
        SHARE_NOTE,
        "",
        "## Examples",
    ]
    for mode, found in ranked:
        lines += ["", f"### {_escape(mode)}", "", *_examples(found)]
    return "\n".join(lines) + "\n"


def _examples(rows: list[Annotation]) -> list[str]:
    first_by_note: dict[str, Annotation] = {}
    for row in rows:
        if row.note:
            first_by_note.setdefault(row.note, row)
    examples = list(first_by_note.values())[:MAX_EXAMPLES]
    if not examples:
        return ["- No notes recorded."]
    return [f"- {_escape(row.note)} (trace {_escape(row.trace_id)})" for row in examples]


def _count(n: int, noun: str) -> str:
    return f"{n} {noun}" if n == 1 else f"{n} {noun}s"


def _escape(text: str) -> str:
    """Keep free text from breaking the table or being read as Markdown or HTML."""
    return re.sub(r"([\\`*|<])", r"\\\1", text)


def _annotation(row: Any, where: str) -> Annotation:
    values = row if isinstance(row, Mapping) else dict(zip(Annotation._fields, row, strict=False))
    # Collapse whitespace: a line break in a note would end its table row or list item.
    clean = {
        name: " ".join(str(values[name]).split()) if values.get(name) is not None else ""
        for name in Annotation._fields
    }
    for name in ("trace_id", "failure_mode"):
        if not clean[name]:
            raise ValueError(f"{where}: missing {name}")
    return Annotation(**clean)


def _read_csv(path: str | Path) -> Iterator[tuple[int, Mapping[str, Any]]]:
    with open(path, encoding="utf-8-sig", newline="") as f:  # -sig: Excel writes a BOM
        reader = csv.DictReader(f)
        missing = {"trace_id", "failure_mode"} - set(reader.fieldnames or [])
        if reader.fieldnames and missing:
            raise ValueError(f"line 1: missing column {', '.join(sorted(missing))}")
        for row in reader:
            yield reader.line_num, row


def _read_jsonl(path: str | Path) -> Iterator[tuple[int, Mapping[str, Any]]]:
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
            yield n, row
