package fair

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

// EnableArchive must be called before serving requests. Every completed action
// keeps an independent evidence bundle; a restart never overwrites an old run.
func (h *Harness) EnableArchive(directory string) error {
	if directory == "" {
		return fmt.Errorf("evidence archive directory is required")
	}
	if err := os.MkdirAll(directory, 0700); err != nil {
		return err
	}
	h.archiveDir = directory
	return nil
}

func (h *Harness) Archive() error {
	if h.archiveDir == "" {
		return nil
	}
	state := h.State()
	data, err := json.MarshalIndent(state, "", "  ")
	if err != nil {
		return err
	}
	directory, err := os.MkdirTemp(h.archiveDir, "evidence-")
	if err != nil {
		return err
	}
	if err = os.WriteFile(filepath.Join(directory, "evidence.json"), data, 0600); err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(directory, "report.md"), []byte(Markdown(state)), 0600)
}
