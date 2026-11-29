package go_hemato

import "math"

type CbcIndices struct {
	MCV            float64 `json:"mcv"`
	MCH            float64 `json:"mch"`
	MCHC           float64 `json:"mchc"`
	MentzerIndex   float64 `json:"mentzer_index"`
	GreenKingIndex float64 `json:"green_king_index"`
	SrivastavaIdx  float64 `json:"srivastava_index"`
	EnglandFraser  float64 `json:"england_fraser_index"`
	RPI            float64 `json:"rpi"`
	Impression     string  `json:"impression"`
}

func ComputeCbcIndices(hb, hct, rbc, rdw, reticPct float64) CbcIndices {
	if rbc <= 0.1 {
		rbc = 0.1
	}
	if hct <= 1.0 {
		hct = 1.0
	}
	mcv := (hct * 10.0) / rbc
	mch := (hb * 10.0) / rbc
	mchc := (hb * 100.0) / hct

	mentzer := mcv / rbc
	greenKing := (mcv * mcv * rdw) / math.Max(1.0, 100.0*hb)
	srivastava := mch / rbc
	englandFraser := mcv - rbc - (5.0 * hb) - 3.4

	tauMat := 1.0
	if hct < 20.0 {
		tauMat = 2.5
	} else if hct < 30.0 {
		tauMat = 2.0
	} else if hct < 40.0 {
		tauMat = 1.5
	}
	rpi := reticPct * (hct / 45.0) * (1.0 / tauMat)

	impression := "Normocytic Profile"
	if mcv < 80.0 {
		if mentzer < 13.0 && greenKing < 65.0 {
			impression = "Probable Beta-Thalassemia Trait (Microcytic Erythrocytosis)"
		} else {
			impression = "Probable Iron Deficiency Anemia (IDA)"
		}
	} else if mcv > 100.0 {
		impression = "Macrocytic Anemia (Evaluate B12 / Folate / Reticulocytosis)"
	}

	return CbcIndices{
		MCV:            math.Round(mcv*10) / 10,
		MCH:            math.Round(mch*10) / 10,
		MCHC:           math.Round(mchc*10) / 10,
		MentzerIndex:   math.Round(mentzer*100) / 100,
		GreenKingIndex: math.Round(greenKing*10) / 10,
		SrivastavaIdx:  math.Round(srivastava*100) / 100,
		EnglandFraser:  math.Round(englandFraser*10) / 10,
		RPI:            math.Round(rpi*100) / 100,
		Impression:     impression,
	}
}

func ComputeGanzoniIronDeficitMg(weightKg, hbTarget, hbActual float64) float64 {
	depot := 500.0
	if weightKg < 35.0 {
		depot = 15.0 * weightKg
	}
	deficit := weightKg*(hbTarget-hbActual)*2.4 + depot
	return math.Max(0, math.Round(deficit))
}
