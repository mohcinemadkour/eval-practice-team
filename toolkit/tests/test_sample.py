import warnings
from collections import Counter

import pytest

from evalkit.sample import stratified
from evalkit.traces import Trace


def make(**sizes):
    """make(a=3, b=1) -> 4 traces, metadata {"model": "a"} or {"model": "b"}."""
    return [
        Trace(id=f"{name}{i}", input=i, output=i, metadata={"model": name})
        for name, size in sizes.items()
        for i in range(size)
    ]


def counts(traces, key="model"):
    return Counter(t.metadata[key] for t in traces)


def ids(traces):
    return [t.id for t in traces]


def test_allocates_proportionally():
    sample = stratified(make(a=60, b=30, c=10), 10, "model", seed=1)
    assert counts(sample) == {"a": 6, "b": 3, "c": 1}
    assert len(set(ids(sample))) == 10  # no trace is drawn twice


def test_rounding_still_returns_exactly_n():
    # Exact quotas are 3.33 each, so one stratum gets the spare trace.
    sample = stratified(make(a=10, b=10, c=10), 10, "model", seed=1)
    assert sorted(counts(sample).values()) == [3, 3, 4]


def test_rare_stratum_gets_at_least_one():
    sample = stratified(make(big=997, rare=2, rarer=1), 10, "model", seed=1)
    assert counts(sample) == {"big": 8, "rare": 1, "rarer": 1}


def test_same_seed_same_sample_and_different_seeds_differ():
    traces = make(a=50, b=50)
    first = stratified(traces, 10, "model", seed=1)
    assert first == stratified(traces, 10, "model", seed=1)
    assert len({tuple(ids(stratified(traces, 10, "model", seed=s))) for s in range(5)}) == 5


def test_sample_keeps_input_order():
    traces = make(a=20, b=20)
    sample = ids(stratified(traces, 10, "model", seed=3))
    assert sample == [i for i in ids(traces) if i in set(sample)]


def test_by_callable():
    traces = [Trace(id=str(i), input="x" * i, output="") for i in range(10)]
    sample = stratified(traces, 5, lambda t: "long" if len(t.input) >= 8 else "short", seed=1)
    assert Counter(len(t.input) >= 8 for t in sample) == {False: 4, True: 1}


def test_missing_metadata_key_is_one_unknown_stratum():
    traces = make(a=8)
    traces += [Trace(id="none", input=0, output=0, metadata={"model": None})]
    traces += [Trace(id="named", input=0, output=0, metadata={"model": "unknown"})]
    traces += [Trace(id=f"missing{i}", input=0, output=0) for i in range(6)]
    sample = stratified(traces, 4, "model", seed=1)
    # 8 "a" and 8 "unknown": an even split shows the last three groups share one stratum.
    assert Counter(t.metadata.get("model") == "a" for t in sample) == {True: 2, False: 2}


def test_key_no_trace_has_still_samples():
    assert len(stratified(make(a=5, b=5), 4, "nope", seed=1)) == 4


def test_unhashable_metadata_values():
    traces = [Trace(id=str(i), input=0, output=0, metadata={"tags": [i % 2]}) for i in range(10)]
    sample = stratified(traces, 4, "tags", seed=1)
    assert Counter(t.metadata["tags"][0] for t in sample) == {0: 2, 1: 2}


@pytest.mark.parametrize("n", [4, 5, 100])
def test_n_at_or_above_population_returns_everything_once(n):
    traces = make(a=3, b=1)
    assert stratified(traces, n, "model", seed=1) == traces


def test_one_stratum():
    sample = stratified(make(a=20), 7, "model", seed=1)
    assert len(set(ids(sample))) == 7


def test_many_small_strata_all_covered_when_n_allows():
    traces = make(**{f"s{i}": 2 for i in range(50)})
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        sample = stratified(traces, 60, "model", seed=1)
    assert len(sample) == 60
    assert len(counts(sample)) == 50


def test_more_strata_than_n_returns_n_from_the_largest_and_warns():
    traces = make(**{f"s{i}": 1 for i in range(20)}, big=5, mid=3)
    with pytest.warns(UserWarning, match="22 strata"):
        sample = stratified(traces, 6, "model", seed=1)
    assert len(sample) == 6
    assert set(counts(sample).values()) == {1}
    assert {"big", "mid"} <= set(counts(sample))


def test_empty_inputs_and_negative_n():
    assert stratified([], 5, "model", seed=1) == []
    assert stratified(make(a=3), 0, "model", seed=1) == []
    with pytest.raises(ValueError, match="n must be"):
        stratified(make(a=3), -1, "model", seed=1)


def test_allocation_invariants_over_many_shapes():
    for sizes in ([1, 1, 98], [7, 7, 7, 7], [40, 1, 1, 1, 1], [5, 9, 2, 30], [3, 3, 1, 90, 90]):
        traces = make(**{f"s{i}": size for i, size in enumerate(sizes)})
        for n in range(len(sizes), sum(sizes) + 1):
            got = counts(stratified(traces, n, "model", seed=n))
            assert sum(got.values()) == n
            assert len(got) == len(sizes)
