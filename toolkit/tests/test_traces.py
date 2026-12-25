import json

import pytest

from evalkit.traces import Trace, load_jsonl


def write(tmp_path, lines):
    p = tmp_path / "traces.jsonl"
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return p


def test_happy_path(tmp_path):
    p = write(tmp_path, [
        json.dumps({"id": "a", "input": "q1", "output": "a1", "metadata": {"m": 1}}),
        json.dumps({"id": "b", "input": "q2", "output": "a2"}),
    ])
    traces = load_jsonl(p)
    assert traces == [
        Trace(id="a", input="q1", output="a1", metadata={"m": 1}),
        Trace(id="b", input="q2", output="a2", metadata={}),
    ]


def test_blank_lines_skipped(tmp_path):
    p = write(tmp_path, ["", json.dumps({"id": "a", "input": "x", "output": "y"}), "   ", ""])
    assert [t.id for t in load_jsonl(p)] == ["a"]


def test_bad_json_names_line_number(tmp_path):
    p = write(tmp_path, [json.dumps({"id": "a"}), "", "{not json"])
    with pytest.raises(ValueError, match=r"line 3"):
        load_jsonl(p)


def test_non_object_line_is_value_error(tmp_path):
    p = write(tmp_path, ["[1, 2]"])
    with pytest.raises(ValueError, match=r"line 1"):
        load_jsonl(p)


def test_missing_id_gets_line_id(tmp_path):
    p = write(tmp_path, [
        json.dumps({"input": "x", "output": "y"}),
        "",
        json.dumps({"input": "x2", "output": "y2"}),
    ])
    assert [t.id for t in load_jsonl(p)] == ["line-1", "line-3"]
    assert [t.id for t in load_jsonl(p)] == ["line-1", "line-3"]  # stable across calls
