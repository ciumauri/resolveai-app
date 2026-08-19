"""Validação CPF/CNPJ e helpers de pagador."""

import pytest

from app.utils.br_documents import (
    digits_only,
    is_valid_cnpj,
    is_valid_cpf,
    mercado_pago_identification_from_digits,
    parse_cpf_or_cnpj,
    split_payer_name,
)


@pytest.mark.unit
def test_digits_only():
    assert digits_only("123.456.789-09") == "12345678909"


@pytest.mark.unit
def test_valid_cpf():
    # CPF válido conhecido (dígitos verificadores ok)
    assert is_valid_cpf("52998224725")
    assert not is_valid_cpf("11111111111")
    assert not is_valid_cpf("123")


@pytest.mark.unit
def test_valid_cnpj():
    assert is_valid_cnpj("11222333000181")
    assert not is_valid_cnpj("00000000000000")


@pytest.mark.unit
def test_parse_cpf_or_cnpj():
    assert parse_cpf_or_cnpj("529.982.247-25") == ("CPF", "52998224725")
    assert parse_cpf_or_cnpj("11.222.333/0001-81") == ("CNPJ", "11222333000181")
    with pytest.raises(ValueError):
        parse_cpf_or_cnpj("123")
    with pytest.raises(ValueError):
        parse_cpf_or_cnpj("12345678901")


@pytest.mark.unit
def test_split_payer_name():
    assert split_payer_name("") == ("Cliente", ".")
    assert split_payer_name("Maria") == ("Maria", ".")
    assert split_payer_name("Maria Silva Santos") == ("Maria", "Silva Santos")


@pytest.mark.unit
def test_mp_identification():
    assert mercado_pago_identification_from_digits("52998224725") == ("CPF", "52998224725")
    assert mercado_pago_identification_from_digits("11222333000181") == ("CNPJ", "11222333000181")
