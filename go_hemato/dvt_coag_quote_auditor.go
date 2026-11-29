package go_hemato

import "math"

type QuoteAuditResult struct {
	ProcedureCode     string  `json:"procedure_code"`
	BilledUSD         float64 `json:"billed_usd"`
	MedicareAspUSD    float64 `json:"medicare_asp_usd"`
	MarkupPct         float64 `json:"markup_pct"`
	PotentialSavings  float64 `json:"potential_savings_usd"`
	AuditFlag         string  `json:"audit_flag"`
	AlternativeOption string  `json:"alternative_option"`
}

func AgeAdjustedDDimerCutoff(ageYears float64) float64 {
	if ageYears <= 50.0 {
		return 500.0
	}
	return ageYears * 10.0
}

func AuditHematologyQuote(code string, billedUSD float64) QuoteAuditResult {
	aspBenchmarks := map[string]struct {
		asp  float64
		alt  string
		flag string
	}{
		"J1439": {1120.0, "Iron Sucrose (Venofer J1756) or Ferric Derisomaltose (J1437) at freestanding infusion center", "HOPD Buy-and-Bill IV Iron Markup"},
		"93970": {245.0, "Independent Vascular Lab Bilateral Venous Duplex (CPT 93970)", "Hospital Outpatient Facility Fee Inflation"},
		"36475": {1480.0, "Conservative Compression + Single-Segment RFA Only if T90 < 15s & CEAP >= C2", "Multi-Vessel Vein Clinic Upcoding"},
		"81241": {310.0, "Targeted Thrombophilia Panel (Only if provoked/unprovoked criteria met)", "Unbundled Genetic Panel Markup"},
		"99195": {135.0, "Red Cross / Community Blood Center Therapeutic Donation ($0.00)", "Zero-Cost Blood Center Alternative Available"},
		"38222": {1650.0, "Outpatient Hematology Suite Bone Marrow Biopsy + Flow Cytometry", "Facility Overhead Surcharge"},
	}

	b, ok := aspBenchmarks[code]
	if !ok {
		b = struct {
			asp  float64
			alt  string
			flag string
		}{400.0, "Request itemized CPT/J-Code Medicare ASP + 6% benchmark", "Unverified Hematology Charge"}
	}

	markup := ((billedUSD - b.asp) / math.Max(1.0, b.asp)) * 100.0
	savings := math.Max(0.0, billedUSD-b.asp*1.25)

	return QuoteAuditResult{
		ProcedureCode:     code,
		BilledUSD:         billedUSD,
		MedicareAspUSD:    b.asp,
		MarkupPct:         math.Round(markup*10) / 10,
		PotentialSavings:  math.Round(savings),
		AuditFlag:         b.flag,
		AlternativeOption: b.alt,
	}
}
