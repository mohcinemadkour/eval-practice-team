import json
from pathlib import Path

import pytest

from evalkit.report import failure_modes, load_annotations

GOLDEN = Path(__file__).parent / "golden"


def golden(name):
    return (GOLDEN / name).read_text(encoding="utf-8")


@pytest.mark.parametrize("source", ["annotations.csv", "annotations.jsonl"])
def test_file_matches_golden_report(source):
    assert failure_modes(GOLDEN / source) == golden("failure_modes.md")
    assert failure_modes(str(GOLDEN / source)) == golden("failure_modes.md")


def test_rows_in_memory_match_golden_report():
    rows = load_annotations(GOLDEN / "annotations.csv")
    assert rows[1] == ("t2", "missing citation", "No link for the refund claim")
    assert failure_modes(rows) == golden("failure_modes.md")
    as_dicts = [{"trace_id": t, "failure_mode": m, "note": n} for t, m, n in rows]
    assert failure_modes(as_dicts) == golden("failure_modes.md")


def test_table_is_sorted_by_count_with_share():
    rows = [("1", "rare", ""), ("2", "common", ""), ("3", "common", "")]
    table = [line for line in failure_modes(rows).splitlines() if line.startswith("| ")]
    assert table[1:] == ["| common | 2 | 66.7% |", "| rare | 1 | 33.3% |"]


def test_at_most_two_examples_per_mode():
    report = failure_modes([(str(i), "m", f"note {i}") for i in range(5)])
    assert "note 0" in report
    assert "note 1" in report
    assert "note 2" not in report


@pytest.mark.parametrize(
    ("name", "text"),
    [("a.csv", ""), ("b.csv", "trace_id,failure_mode,note\n"), ("c.jsonl", ""), ("d.jsonl", "\n")],
)
def test_empty_file_matches_golden_empty_report(tmp_path, name, text):
    path = tmp_path / name
    path.write_text(text, encoding="utf-8")
    assert failure_modes(path) == golden("failure_modes_empty.md")


def test_empty_rows_match_golden_empty_report():
    assert failure_modes([]) == golden("failure_modes_empty.md")


def test_csv_saved_by_excel_with_bom(tmp_path):
    path = tmp_path / "a.csv"
    path.write_text("trace_id,failure_mode,note\nt1,m,n\n", encoding="utf-8-sig")
    assert load_annotations(path) == [("t1", "m", "n")]


@pytest.mark.parametrize(
    ("name", "text", "message"),
    [
        ("a.csv", "id,mode\n1,x\n", "failure_mode"),
        ("a.csv", "trace_id,failure_mode,note\nt1,m,n\nt2,,n\n", r"line 3.*failure_mode"),
        ("a.jsonl", json.dumps({"failure_mode": "m"}), r"line 1.*trace_id"),
        ("a.jsonl", "\n{bad", r"line 2.*invalid JSON"),
        ("a.jsonl", "[1]", r"line 1.*JSON object"),
        ("a.txt", "", r"\.csv or \.jsonl"),
    ],
)
def test_bad_files_raise_and_name_the_problem(tmp_path, name, text, message):
    path = tmp_path / name
    path.write_text(text, encoding="utf-8")
    with pytest.raises(ValueError, match=message):
        failure_modes(path)


def test_bad_row_in_memory_names_the_row():
    with pytest.raises(ValueError, match=r"row 2.*failure_mode"):
        failure_modes([("t1", "m", ""), ("t2", " ", "")])
