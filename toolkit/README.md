# evalkit

Small, dependency-free helpers for AI evaluation work. Python 3.10+.

## Install

```bash
pip install -e ".[dev]"   # from this directory; "dev" adds pytest and ruff
```

## Usage

```python
from evalkit.traces import load_jsonl

traces = load_jsonl("traces.jsonl")   # one JSON object per line
print(len(traces), traces[0].id)      # blank lines skipped; missing ids become line-<n>
print(traces[0].input, traces[0].output, traces[0].metadata)
```

Malformed JSON raises `ValueError` naming the line number.

## Test

```bash
npm run test:toolkit   # from the repo root: ruff + pytest
```
