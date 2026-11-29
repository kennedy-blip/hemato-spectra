package handler

import (
	"encoding/json"
	"net/http"
	"strconv"
)

type BiochemResponse struct {
	Engine       string  `json:"engine"`
	Status       string  `json:"status"`
	HbGdL        float64 `json:"hb_g_dl"`
	MentzerIndex float64 `json:"mentzer_index"`
	GanzoniMg    float64 `json:"ganzoni_deficit_mg"`
	DDimerCutoff float64 `json:"age_adjusted_d_dimer_ug_l"`
}

func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")

	q := r.URL.Query()
	hb, _ := strconv.ParseFloat(q.Get("hb"), 64)
	if hb <= 0 {
		hb = 12.8
	}
	mcv, _ := strconv.ParseFloat(q.Get("mcv"), 64)
	if mcv <= 0 {
		mcv = 86.0
	}
	rbc, _ := strconv.ParseFloat(q.Get("rbc"), 64)
	if rbc <= 0 {
		rbc = 4.4
	}
	wt, _ := strconv.ParseFloat(q.Get("weight"), 64)
	if wt <= 0 {
		wt = 70.0
	}
	age, _ := strconv.ParseFloat(q.Get("age"), 64)
	if age <= 0 {
		age = 58.0
	}

	mentzer := mcv / rbc
	ganzoni := wt*(13.5-hb)*2.4 + 500.0
	if ganzoni < 0 {
		ganzoni = 0
	}
	ddimer := 500.0
	if age > 50 {
		ddimer = age * 10.0
	}

	resp := BiochemResponse{
		Engine:       "Go 1.22 Serverless (api/hemato_biochem.go)",
		Status:       "ok",
		HbGdL:        hb,
		MentzerIndex: mentzer,
		GanzoniMg:    ganzoni,
		DDimerCutoff: ddimer,
	}
	_ = json.NewEncoder(w).Encode(resp)
}
