"""Draw representative samples of traces for error review."""

from __future__ import annotations

import heapq
import random
import warnings
from collections.abc import Callable, Hashable, Sequence
from typing import Any

from .traces import Trace

UNKNOWN = "unknown"


def stratified(
    traces: Sequence[Trace], n: int, by: str | Callable[[Trace], Any], seed: int
) -> list[Trace]:
    """Return ``n`` traces, split across strata in proportion to their size.

    ``by`` is a metadata key or a function of the trace. Traces without a value for it
    (missing key, or None) share the stratum ``"unknown"``. The same seed gives the same
    sample, in input order.

    Every stratum gets at least one trace. If ``n`` is smaller than the number of strata
    that is impossible: the ``n`` largest strata get one each (the seed breaks ties) and a
    UserWarning says so. If ``n`` is at least ``len(traces)``, every trace is returned once.
    """
    if n < 0:
        raise ValueError(f"n must be 0 or more, got {n}")
    if n >= len(traces):
        return list(traces)
    if n == 0:
        return []

    strata: dict[Hashable, list[int]] = {}
    for i, trace in enumerate(traces):
        strata.setdefault(_stratum(trace, by), []).append(i)

    rng = random.Random(seed)
    groups = list(strata.values())
    if n < len(groups):
        warnings.warn(
            f"n={n} is too small to cover all {len(groups)} strata; sampling the {n} largest",
            stacklevel=2,
        )
        rng.shuffle(groups)
        groups = sorted(groups, key=len, reverse=True)[:n]
        sizes = [1] * n
    else:
        sizes = _allocate([len(g) for g in groups], n)

    picked = [i for g, size in zip(groups, sizes, strict=True) for i in rng.sample(g, size)]
    return [traces[i] for i in sorted(picked)]


def _stratum(trace: Trace, by: str | Callable[[Trace], Any]) -> Hashable:
    value = by(trace) if callable(by) else trace.metadata.get(by)
    if value is None:
        return UNKNOWN
    try:
        hash(value)
    except TypeError:  # JSON metadata can hold lists and objects
        return repr(value)
    return value


def _allocate(sizes: list[int], n: int) -> list[int]:
    """Split n over strata by largest remainder, at least 1 each. len(sizes) <= n <= sum(sizes)."""
    total = sum(sizes)
    alloc = [max(1, n * size // total) for size in sizes]

    def surplus(i: int) -> int:  # how far above its exact quota stratum i is, times total
        return alloc[i] * total - n * sizes[i]

    short = n - sum(alloc)
    if short > 0:
        for i in sorted(range(len(sizes)), key=surplus)[:short]:
            alloc[i] += 1
    elif short < 0:  # the minimum of 1 overspent: take back from the most over-served strata
        heap = [(-surplus(i), i) for i in range(len(sizes)) if alloc[i] > 1]
        heapq.heapify(heap)
        for _ in range(-short):
            _, i = heapq.heappop(heap)
            alloc[i] -= 1
            if alloc[i] > 1:
                heapq.heappush(heap, (-surplus(i), i))
    return alloc
