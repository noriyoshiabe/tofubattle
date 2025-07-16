package admin

import (
	"bufio"
	"context"
	"fmt"
	"net/http"
	"os"
	"os/exec"

	"tofu/middleware/log"
)

func (h *adminHandler) Stat(w http.ResponseWriter, _ *http.Request) {
	file, err := os.Open("/proc/meminfo")
	if err != nil {
		log.Error("/proc/meminfo open failed.", "err", err)
		http.Error(w, "/proc/meminfo open failed.", http.StatusInternalServerError)
		return
	}
	defer file.Close()

	cmd := exec.CommandContext(context.Background(), "/usr/bin/df")
	out, err := cmd.CombinedOutput()
	if err != nil {
		log.Error("/usr/bin/df failed.", "err", err)
		http.Error(w, "/usr/bin/df.", http.StatusInternalServerError)
		return
	}

	fmt.Fprintf(w, "[/proc/meminfo]\n")

	bufio.NewScanner(file)
	scanner := bufio.NewScanner(file)

	for scanner.Scan() {
		fmt.Fprintf(w, "%s\n", scanner.Text())
	}

	fmt.Fprintf(w, "\n")
	fmt.Fprintf(w, "[/usr/bin/df]\n")

	w.Write(out)
}
