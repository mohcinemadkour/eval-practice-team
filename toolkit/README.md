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

### Sample traces for error review

```python
from evalkit.sample import stratified

to_review = stratified(traces, 50, by="model", seed=7)   # by: a metadata key or a function
```

Each stratum gets a share of the sample in proportion to its size, and at least one trace.
Traces without the key go to the stratum `"unknown"`. The same seed gives the same sample.
If `n` is smaller than the number of strata, the `n` largest get one trace each, with a warning.

### Report failure modes

```python
from evalkit.report import failure_modes

print(failure_modes("annotations.csv"))   # or .jsonl, or rows of (trace_id, failure_mode, note)
```

Returns Markdown: a table of failure modes with count and share, then up to 2 example notes for each.
CSV files need a header row. `trace_id` and `failure_mode` are required on every row; `note` is optional.

## Test

```bash
npm run test:toolkit   # from the repo root: ruff + pytest
```
