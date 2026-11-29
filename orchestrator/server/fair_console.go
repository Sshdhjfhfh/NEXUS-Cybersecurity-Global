package server

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/nexus-ia/nexus/lab/fair"
)

// The exhibition adapter uses the console's existing JWT boundary. It is opt-in
// on the host and never accepts a target, command, template or file from clients.
func (s *Server) registerFairRoutes(mux *http.ServeMux) {
	ctx := s.ctx
	if ctx == nil {
		ctx = context.Background()
	}
	c := newFairConsole(ctx, os.Getenv("NEXUS_FAIR_DEMO") == "1", os.Getenv("NEXUS_FAIR_ARCHIVE_DIR"))
	mux.HandleFunc("GET /api/fair", c.state)
	mux.HandleFunc("POST /api/fair/run", c.run)
	mux.HandleFunc("GET /api/fair/report", c.report)
}

type fairConsole struct {
	mu      sync.Mutex
	enabled bool
	archive string
	h       *fair.Harness
	ctx     context.Context
}

func newFairConsole(ctx context.Context, enabled bool, archive string) *fairConsole {
	c := &fairConsole{enabled: enabled, archive: archive, ctx: ctx}
	if ctx.Done() != nil {
		go func() {
			<-ctx.Done()
			c.mu.Lock()
			defer c.mu.Unlock()
			if c.h != nil {
				c.h.Close()
			}
		}()
	}
	return c
}
func (c *fairConsole) snapshot() fair.State {
	if c.h == nil {
		return fair.State{Runs: []fair.Run{}, Posture: []fair.PostureRun{}}
	}
	return c.h.State()
}
func (c *fairConsole) state(w http.ResponseWriter, r *http.Request) {
	c.mu.Lock()
	defer c.mu.Unlock()
	writeJSON(w, 200, map[string]any{"enabled": c.enabled, "state": c.snapshot()})
}
func (c *fairConsole) run(w http.ResponseWriter, r *http.Request) {
	if !c.enabled {
		writeErr(w, 503, "La demostración local no está habilitada en este servidor")
		return
	}
	if !strings.HasPrefix(r.Header.Get("Authorization"), "Bearer ") {
		writeErr(w, 403, "Se requiere la sesión del panel para ejecutar la demostración")
		return
	}
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		writeErr(w, 415, "Se requiere JSON")
		return
	}
	if r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		writeErr(w, 403, "Origen externo no permitido")
		return
	}
	var body struct {
		Mode string `json:"mode"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if decoder.Decode(&body) != nil || decoder.Decode(new(any)) != io.EOF {
		writeErr(w, 400, "Solicitud inválida; el objetivo local es fijo")
		return
	}
	switch body.Mode {
	case "baseline", "secured", "posture-baseline", "posture-secured", "evaluate":
	default:
		writeErr(w, 400, "Acción desconocida")
		return
	}
	if !c.mu.TryLock() {
		writeErr(w, 409, "Ya hay una comprobación en curso")
		return
	}
	defer c.mu.Unlock()
	if c.ctx.Err() != nil {
		writeErr(w, 503, "El servidor se está deteniendo")
		return
	}
	if c.h == nil {
		if c.archive == "" {
			writeErr(w, 503, "Falta configurar el respaldo de evidencias")
			return
		}
		h, err := fair.New()
		if err != nil {
			writeErr(w, 500, "No se pudo crear el laboratorio local")
			return
		}
		if err = h.EnableArchive(c.archive); err != nil {
			h.Close()
			writeErr(w, 500, "No se pudo preparar el respaldo de evidencias")
			return
		}
		c.h = h
	}
	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()
	var err error
	switch body.Mode {
	case "baseline":
		_, err = c.h.Run(ctx, false)
	case "secured":
		_, err = c.h.Run(ctx, true)
	case "posture-baseline":
		_, err = c.h.AuditPosture(ctx, false)
	case "posture-secured":
		_, err = c.h.AuditPosture(ctx, true)
	case "evaluate":
		_, err = c.h.Evaluate(ctx)
	}
	if err != nil {
		writeErr(w, 500, "La comprobación no terminó; no se publicaron resultados parciales")
		return
	}
	if err = c.h.Archive(); err != nil {
		writeErr(w, 500, "La prueba terminó, pero falló el respaldo; descarga el informe antes de cerrar")
		return
	}
	writeJSON(w, 200, map[string]any{"enabled": c.enabled, "state": c.snapshot()})
}
func (c *fairConsole) report(w http.ResponseWriter, r *http.Request) {
	c.mu.Lock()
	defer c.mu.Unlock()
	state := c.snapshot()
	if len(state.Runs) == 0 && len(state.Posture) == 0 {
		writeErr(w, 409, "Ejecuta una comprobación antes de exportar")
		return
	}
	writeJSON(w, 200, map[string]any{"state": state, "markdown": fair.Markdown(state)})
}
