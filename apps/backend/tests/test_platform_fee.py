from decimal import Decimal

import pytest

from app.services.platform_fee import photographer_net_from_gross, split_service_gross


@pytest.mark.unit
def test_split_sums_to_gross():
    result = split_service_gross(Decimal("100.00"), Decimal("10"), Decimal("10"))
    assert result.platform == Decimal("10.00")
    assert result.referral == Decimal("10.00")
    assert result.provider == Decimal("80.00")
    assert result.platform + result.referral + result.provider == Decimal("100.00")


@pytest.mark.unit
def test_split_rounding_uses_provider_residual():
    result = split_service_gross(Decimal("99.99"), Decimal("10"), Decimal("10"))
    assert result.platform + result.referral + result.provider == Decimal("99.99")


@pytest.mark.unit
def test_photographer_net_compat():
    assert photographer_net_from_gross(Decimal("100"), Decimal("10")) == Decimal("90.00")
    assert photographer_net_from_gross(Decimal("100"), Decimal("0")) == Decimal("100.00")
