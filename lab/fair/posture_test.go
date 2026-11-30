package fair

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPostureCapturesHTTPThenVerifiedTLS(t *testing.T) {
	h := newTestHarness(t)
	before, err := h.AuditPosture(context.Background(), false)
	if err != nil {
		t.Fatal(err)
	}
	rules := map[string]bool{}
	severities := map[string]int{}
	for _, f := range before.Findings {
		rules[f.Rule] = true
		severities[f.Severity]++
		if f.EvidenceID != before.ID {
			t.Fatal("unlinked evidence")
		}
	}
	for _, r := range []string{"cleartext", "missing-csp", "missing-nosniff", "cookie-flags"} {
		if !rules[r] {
			t.Fatalf("missing rule %s", r)
		}
	}
	if severities["medium"] != 2 || severities["low"] != 2 || len(before.Findings) != 4 {
		t.Fatalf("unexpected severity distribution: %v", severities)
	}
	after, err := h.AuditPosture(context.Background(), true)
	if err != nil {
		t.Fatal(err)
	}
	if before.TLSVerified || !after.TLSVerified || len(after.Findings) != 0 {
		t.Fatalf("unexpected TLS or findings: %+v", after)
	}
	if !strings.Contains(after.Capture, "Strict-Transport-Security: max-age=31536000") || !strings.Contains(after.Capture, "HttpOnly; Secure; SameSite=Strict") {
		t.Fatal("correction absent from actual capture")
	}
	for _, run := range []PostureRun{before, after} {
		hash := sha256.Sum256([]byte(run.Capture))
		if run.SHA256 != hex.EncodeToString(hash[:]) {
			t.Fatal("capture digest mismatch")
		}
	}
	state := h.State()
	state.Posture[0].Observation.Headers["Content-Type"][0] = "changed"
	if h.State().Posture[0].Observation.Headers["Content-Type"][0] == "changed" {
		t.Fatal("evidence mutated")
	}
	if !strings.Contains(Markdown(h.State()), after.SHA256) {
		t.Fatal("export missing evidence")
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := h.AuditPosture(ctx, false); err == nil {
		t.Fatal("cancellation ignored")
	}
	if len(h.State().Posture) != 2 {
		t.Fatal("partial run published")
	}
}

func TestArchiveSurvivesNewHarness(t *testing.T) {
	h := newTestHarness(t)
	dir := t.TempDir()
	if err := h.EnableArchive(dir); err != nil {
		t.Fatal(err)
	}
	if _, err := h.AuditPosture(context.Background(), false); err != nil {
		t.Fatal(err)
	}
	if err := h.Archive(); err != nil {
		t.Fatal(err)
	}
	if err := h.Archive(); err != nil {
		t.Fatal(err)
	}
	files, err := filepath.Glob(filepath.Join(dir, "evidence-*", "evidence.json"))
	if err != nil || len(files) != 2 {
		t.Fatal("archives overwritten", files, err)
	}
	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		var state State
		if json.Unmarshal(data, &state) != nil || len(state.Posture) != 1 || len(state.Posture[0].Findings) != 4 {
			t.Fatal("archive lost evidence")
		}
		if _, err := os.Stat(filepath.Join(filepath.Dir(file), "report.md")); err != nil {
			t.Fatal(err)
		}
	}
}
