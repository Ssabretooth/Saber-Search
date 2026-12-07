import pytest
from decimal import Decimal
from ingestion.parsers.parliament_register_interests import ParliamentRegisterInterestsParser
from ingestion.errors import ParserSpecGap

def test_parse_text_basic():
    parser = ParliamentRegisterInterestsParser()
    text = """
    1. ACDP
    1.1 Meshoe, Reverend Kenneth
    1. SHARES AND OTHER FINANCIAL INTERESTS
    Name of Company  Number of Shares  Description  Value
    Sanlam  100  Subscription shares  R15 000
    9. OWNERSHIP IN LAND AND PROPERTY
    Residential House, Sunward Park
    """
    doc = parser.parse_text(text)
    assert len(doc.mps) == 1
    assert doc.mps[0].full_name == "Meshoe, Reverend Kenneth"
    # shareholding row + land_property row (real descriptive content, not a placeholder)
    assert len(doc.disclosures) == 2
    shares = next(d for d in doc.disclosures if d.category == "shareholding")
    assert shares.value_zar == 15000
    land = next(d for d in doc.disclosures if d.category == "land_property")
    assert land.description == "Residential House, Sunward Park"

def test_parse_text_zar_with_commas_and_decimals():
    parser = ParliamentRegisterInterestsParser()
    text = """
    1. ACDP
    1.1 Meshoe, Reverend Kenneth
    1. SHARES AND OTHER FINANCIAL INTERESTS
    Sanlam  100  Subscription shares  R 15,000.50
    """
    doc = parser.parse_text(text)
    assert doc.disclosures[0].value_zar == Decimal("15000.50")

def test_parse_text_zero_mps():
    parser = ParliamentRegisterInterestsParser()
    with pytest.raises(ParserSpecGap, match="Zero MPs parsed"):
        parser.parse_text("1. SHARES AND OTHER\nNothing to disclose")


def test_blank_rows_suppressed():
    """Multi-column placeholder rows like 'None  N/A' must not produce disclosures."""
    parser = ParliamentRegisterInterestsParser()
    text = """
    1. ACDP
    1.1 Smith, Mr. John
    1. SHARES AND OTHER FINANCIAL INTERESTS
    None  N/A
    2. REMUNERATED EMPLOYMENT
    None  None
    3. DIRECTORSHIPS
    None
    6. GIFTS, BENEFITS OR HOSPITALITY
    None  N/A
    8. TRAVEL
    None  N/A  None
    """
    doc = parser.parse_text(text)
    assert len(doc.mps) == 1
    assert doc.disclosures == [], f"Expected no disclosures, got {doc.disclosures}"


def test_register_year_extracted():
    """Year in PDF header must be set as period_start/period_end on all disclosures."""
    from datetime import date
    parser = ParliamentRegisterInterestsParser()
    text = """
    REGISTER OF MEMBERS' INTERESTS — 7TH PARLIAMENT, 2024
    1. ACDP
    1.1 Meshoe, Reverend Kenneth
    3. DIRECTORSHIPS
    Acme Holdings  Director since 2019
    """
    doc = parser.parse_text(text)
    assert len(doc.disclosures) == 1
    assert doc.disclosures[0].period_start == date(2024, 1, 1)
    assert doc.disclosures[0].period_end == date(2024, 12, 31)
    assert doc.published_at == date(2024, 1, 1)


def test_real_data_not_suppressed():
    """Rows with real content must survive even when mixed with placeholder columns."""
    parser = ParliamentRegisterInterestsParser()
    text = """
    1. ACDP
    1.1 Jones, Ms. Sarah
    3. DIRECTORSHIPS
    Acme Holdings  Director since 2019
    4. CONSULTANCIES
    None  N/A
    """
    doc = parser.parse_text(text)
    assert len(doc.disclosures) == 1
    assert doc.disclosures[0].category == "directorship"
    assert doc.disclosures[0].counterparty == "Acme Holdings"
