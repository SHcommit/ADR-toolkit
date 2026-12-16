"""Lock the supported shared subset against the actual Python core parser.

This is intentionally not a claim that either parser implements general YAML.
"""
import json
from pathlib import Path

import pytest

from scripts.core.frontmatter import parse

FIXTURES = json.loads(
    (Path(__file__).parents[2] / "apps/observatory/metadata-contract.json").read_text(encoding="utf-8")
)


@pytest.mark.parametrize("fixture", FIXTURES, ids=lambda fixture: fixture["name"])
def test_desktop_shared_metadata_subset(fixture):
    metadata, _ = parse(fixture["text"])
    assert metadata == fixture["expected"]
