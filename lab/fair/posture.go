package fair

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"time"

	"github.com/nexus-ia/nexus/agents/blue"
)

// PostureRun contains a captured response, not a fabricated scanner result.
// Sentinel analyzes the capture passively after one GET to our own fixture.
type PostureRun struct {
	ID          string           `json:"id"`
	At          time.Time        `json:"at"`
	Secured     bool             `json:"secured"`
	URL         string           `json:"url"`
	Capture     string           `json:"capture"`
	SHA256      string           `json:"sha256"`
	TLSVerified bool             `json:"tls_verified"`
	Observation blue.Observation `json:"observation"`
	Findings    []blue.Finding   `json:"findings"`
}

func (h *Harness) AuditPosture(ctx context.Context, secured bool) (PostureRun, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "GET" || r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		cookie := &http.Cookie{Name: "demo_session", Value: "FICTICIO_SIN_VALOR", Path: "/"}
		if secured {
			w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
			w.Header().Set("Strict-Transport-Security", "max-age=31536000")
			w.Header().Set("X-Content-Type-Options", "nosniff")
			cookie.Secure, cookie.HttpOnly, cookie.SameSite = true, true, http.SameSiteStrictMode
		}
		http.SetCookie(w, cookie)
		io.WriteString(w, "<!doctype html><html lang=es><title>Organización ficticia</title><h1>Portal de laboratorio NEXUS</h1><p>Datos sintéticos.</p></html>")
	})
	// httptest supplies a locally trusted test certificate. Verification stays on;
	// this never adds trust to the operating system or opens a public endpoint.
	var target *httptest.Server
	if secured {
		target = httptest.NewTLSServer(handler)
	} else {
		target = httptest.NewServer(handler)
	}
	defer target.Close()
	endpoint, err := url.Parse(target.URL)
	if err != nil {
		return PostureRun{}, err
	}
	client := target.Client()
	transport := client.Transport.(*http.Transport).Clone()
	transport.Proxy = nil
	transport.DialContext = func(ctx context.Context, network, address string) (net.Conn, error) {
		if address != endpoint.Host {
			return nil, fmt.Errorf("destination outside owned posture fixture")
		}
		return (&net.Dialer{Timeout: 2 * time.Second}).DialContext(ctx, "tcp4", address)
	}
	defer transport.CloseIdleConnections()
	client.Transport = transport
	client.Timeout = 3 * time.Second
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return fmt.Errorf("redirect outside posture contract") }
	request, err := http.NewRequestWithContext(ctx, "GET", target.URL+"/", nil)
	if err != nil {
		return PostureRun{}, err
	}
	response, err := client.Do(request)
	if err != nil {
		return PostureRun{}, err
	}
	defer response.Body.Close()
	capture, err := httputil.DumpResponse(response, true)
	if err != nil {
		return PostureRun{}, err
	}
	id := fmt.Sprintf("posture-%d", len(h.posture)+1)
	if len(h.posture) > 0 {
		id = fmt.Sprintf("posture-%d", time.Now().UnixNano())
	}
	observation := blue.Observation{ID: id, Target: asset, Scheme: endpoint.Scheme, Status: response.StatusCode, Headers: response.Header.Clone(), ObservedAt: time.Now().UTC()}
	sentinel, err := blue.New("fair-blue", fixtureAuthorizer{id})
	if err != nil {
		return PostureRun{}, err
	}
	findings, err := sentinel.Analyze(ctx, id, []blue.Observation{observation})
	if err != nil {
		return PostureRun{}, err
	}
	hash := sha256.Sum256(capture)
	run := PostureRun{ID: id, At: observation.ObservedAt, Secured: secured, URL: request.URL.String(), Capture: string(capture), SHA256: hex.EncodeToString(hash[:]), TLSVerified: response.TLS != nil && len(response.TLS.VerifiedChains) > 0, Observation: observation, Findings: findings}
	h.posture = append(h.posture, run)
	if len(h.posture) > 20 {
		h.posture = h.posture[len(h.posture)-20:]
	}
	return run, nil
}
