"""Fail the run if overall p95 is over 2 seconds or errors are over 1%.

The table also shows each request type, for information only.

Usage: python scripts/check_results.py results/<run>/results.jtl
Exit code: 0 = pass, 1 = a limit was missed, 2 = no usable results.
"""
import csv
import sys

MAX_P95_MS = 2000
MAX_ERROR_PCT = 1.0


def read_requests(path):
    """Return {request name: [(milliseconds, ok), ...]}, without transaction rows.

    JMeter writes one row per request and one per Transaction Controller.
    Counting both would count every request twice.
    """
    requests = {}
    with open(path, newline="", encoding="utf-8") as file:
        for row in csv.DictReader(file):
            if row["responseMessage"].startswith("Number of samples in transaction"):
                continue
            sample = (int(row["elapsed"]), row["success"] == "true")
            requests.setdefault(row["label"], []).append(sample)
    return requests


def percentile(values, pct):
    """Same formula as JMeter's HTML report, so both show the same number."""
    values = sorted(values)
    position = pct / 100 * (len(values) + 1)
    if position < 1:
        return values[0]
    if position >= len(values):
        return values[-1]
    index = int(position)
    low, high = values[index - 1], values[index]
    return low + (position - index) * (high - low)


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    try:
        requests = read_requests(sys.argv[1])
    except (OSError, KeyError, ValueError) as error:
        print(f"FAIL: could not read results: {error!r}")
        return 2
    if not requests:
        print("FAIL: no requests in the results file")
        return 2

    every_sample = [sample for samples in requests.values() for sample in samples]
    problems = []

    print(f"{'Request':<24}{'Count':>7}{'Errors':>8}{'Error %':>9}{'p95 ms':>8}")
    for name, samples in [*requests.items(), ("ALL REQUESTS", every_sample)]:
        errors = sum(1 for _, ok in samples if not ok)
        error_pct = 100 * errors / len(samples)
        p95 = percentile([ms for ms, _ in samples], 95)
        print(f"{name:<24}{len(samples):>7}{errors:>8}{error_pct:>9.2f}{p95:>8.0f}")

    # The last row of the table is ALL REQUESTS, so p95 and error_pct are the overall numbers
    if p95 > MAX_P95_MS:
        problems.append(f"p95 {p95:.0f} ms is over {MAX_P95_MS} ms")
    if error_pct > MAX_ERROR_PCT:
        problems.append(f"{error_pct:.2f}% errors is over {MAX_ERROR_PCT}%")

    for problem in problems:
        print(f"FAIL: {problem}")
    if not problems:
        print(f"PASS: p95 <= {MAX_P95_MS} ms and errors <= {MAX_ERROR_PCT}%")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
