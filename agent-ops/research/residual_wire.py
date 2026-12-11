"""Shared wire serialization only, not planner/authorization decision logic."""
import hashlib
from importlib.metadata import version

import rfc8785

CANONICAL_VERSION = "rfc8785/" + version("rfc8785")


def javascript_numbers(value):
    # JSON parsed in JavaScript has binary64 numbers, including integer-looking
    # values outside the safe integer range. Python's JSON parser uses big ints.
    if type(value) is int and abs(value) > 9007199254740991:
        return float(value)
    if isinstance(value, list):
        return [javascript_numbers(x) for x in value]
    if isinstance(value, dict):
        return {k: javascript_numbers(v) for k, v in value.items()}
    return value


def hashed(value):
    return hashlib.sha256(rfc8785.dumps(javascript_numbers(value))).hexdigest()
