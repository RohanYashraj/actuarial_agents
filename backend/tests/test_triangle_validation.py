from actuarial_api.services.actuarial.triangle_validation import validate_triangle


def test_validate_triangle_passes_for_simple_numeric_triangle() -> None:
    triangle = [[100.0, 150.0, 170.0], [90.0, 120.0], [80.0]]
    result = validate_triangle(triangle)
    assert result["status"] == "passed"
    assert result["diagnostics"]["rowCount"] == 3


def test_validate_triangle_fails_for_invalid_cells() -> None:
    triangle = [[100.0, None], ["bad", 120.0]]
    result = validate_triangle(triangle)
    assert result["status"] == "failed"
    assert result["diagnostics"]["issues"]

