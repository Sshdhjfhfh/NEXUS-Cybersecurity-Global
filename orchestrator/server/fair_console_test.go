package server

import (
	"context"
	"encoding/json"
	"github.com/nexus-ia/nexus/lab/fair"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestFairConsoleAuthenticatedCycle(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	c := newFairConsole(ctx, true, t.TempDir())
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/fair", c.state)
	mux.HandleFunc("POST /api/fair/run", c.run)
	mux.HandleFunc("GET /api/fair/report", c.report)
	s := &Server{jwtKey: []byte("test-only-not-a-production-secret")}
	token, err := signJWT(s.jwtKey)
	if err != nil {
		t.Fatal(err)
	}
	handler := s.requireAuth(mux)
	call := func(method, path, body, auth string) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("Content-Type", "application/json")
		if auth != "" {
			r.Header.Set("Authorization", "Bearer "+auth)
		}
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		return w
	}
	if call("GET", "/api/fair", "", "").Code != 401 {
		t.Fatal("unauthenticated state exposed")
	}
	if call("POST", "/api/fair/run", `{"mode":"baseline"}`, "bad").Code != 401 {
		t.Fatal("invalid token accepted")
	}
	if call("GET", "/api/fair/report", "", token).Code != 409 {
		t.Fatal("empty report accepted")
	}
	for _, body := range []string{`{"mode":"baseline","target":"https://example.org"}`, `{"mode":"baseline"}{}`, `{"mode":"shell"}`} {
		if call("POST", "/api/fair/run", body, token).Code != 400 {
			t.Fatal("scope or protocol bypass", body)
		}
	}
	for _, mode := range []string{"baseline", "secured", "posture-baseline", "posture-secured", "evaluate"} {
		if w := call("POST", "/api/fair/run", `{"mode":"`+mode+`"}`, token); w.Code != 200 {
			t.Fatalf("%s: %d %s", mode, w.Code, w.Body.String())
		}
	}
	w := call("GET", "/api/fair/report", "", token)
	var report struct {
		State    fair.State `json:"state"`
		Markdown string     `json:"markdown"`
	}
	if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &report) != nil {
		t.Fatal("report unavailable")
	}
	if len(report.State.Runs) != 2 || len(report.State.Posture) != 2 || len(report.State.Runs[0].Findings) != 2 || len(report.State.Runs[1].Findings) != 0 || len(report.State.Posture[0].Findings) != 4 || !report.State.Posture[1].TLSVerified {
		t.Fatal("cycle not verified")
	}
	for _, finding := range report.State.Runs[0].Findings {
		if finding.Severity != "alta" {
			t.Fatalf("unexpected active severity: %s", finding.Severity)
		}
		linked := false
		for _, observation := range report.State.Runs[0].Observations {
			if observation.ID == finding.EvidenceID && observation.Succeeded && observation.Status == 200 {
				linked = true
			}
		}
		if !linked {
			t.Fatalf("finding without successful response evidence: %s", finding.ID)
		}
		if !strings.Contains(report.Markdown, finding.EvidenceID) {
			t.Fatal("report lost finding evidence")
		}
	}
	if !strings.Contains(report.Markdown, report.State.Posture[1].SHA256) {
		t.Fatal("report missing evidence")
	}
	c.enabled = false
	if call("POST", "/api/fair/run", `{"mode":"baseline"}`, token).Code != 503 {
		t.Fatal("disabled demo executed")
	}
}
