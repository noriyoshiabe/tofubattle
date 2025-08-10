package admin

import (
	"bufio"
	"context"
	_ "embed"
	"fmt"
	"html/template"
	"net/http"
	"os"
	"os/exec"
	"strings"
	"time"

	"tofu/middleware/log"
	"tofu/util"
)

const (
	AdminStatRequest  = "stat:request"
	AdminStatResponse = "stat:response"
)

//go:embed template/statvm.html
var templateAdminStatVM string

//go:embed template/statredis.html
var templateAdminStatRedis string

type AdminStat struct {
	ID       string
	Hostname string
	VMStat   string
	MemInfo  string
	DF       string
}

func (h *adminHandler) StatVM(w http.ResponseWriter, _ *http.Request) {
	h.mu.Lock()
	statID := h.statID

	if statID != "" {
		h.mu.Unlock()
		fmt.Fprintf(w, "Processing...")
		return
	}

	h.statID = util.RandomBase36(8)
	h.stats = make([]*AdminStat, 0)

	h.mu.Unlock()

	err := h.s.Admin.PublishMessage(AdminStatRequest, h.statID)
	h.TraceStoreError(err)

	time.Sleep(time.Second * 4)

	h.mu.Lock()
	stats := h.stats
	h.stats = nil
	h.statID = ""
	h.mu.Unlock()

	tmpl := template.New("tmpl")
	tmpl = template.Must(tmpl.Parse(templateLayout))
	tmpl = template.Must(tmpl.Parse(templateAdminStatVM))

	err = tmpl.Execute(w, stats)
	if err != nil {
		log.Error("tmpl.Execute() failed.", "err", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
}

func (h *adminHandler) StatRedis(w http.ResponseWriter, _ *http.Request) {
	redisInfo, err := h.s.Admin.RedisInfo()
	h.TraceStoreError(err)

	tmpl := template.New("tmpl")
	tmpl = template.Must(tmpl.Parse(templateLayout))
	tmpl = template.Must(tmpl.Parse(templateAdminStatRedis))

	err = tmpl.Execute(w, redisInfo)
	if err != nil {
		log.Error("tmpl.Execute() failed.", "err", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
}

func (h *adminHandler) stat(id string) (*AdminStat, error) {
	hostname, err := os.Hostname()
	if err != nil {
		return nil, fmt.Errorf("os.Hostname() failed. err=%w", err)
	}

	cmd := exec.CommandContext(context.Background(), "/usr/bin/vmstat", "1", "3")
	vmstat, err := cmd.CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("/usr/bin/vmstat failed. err=%w", err)
	}

	file, err := os.Open("/proc/meminfo")
	if err != nil {
		return nil, fmt.Errorf("/proc/meminfo open failed. err=%w", err)
	}
	defer file.Close()

	linesMemInfo := []string{}

	bufio.NewScanner(file)
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		linesMemInfo = append(linesMemInfo, scanner.Text())
	}

	cmd = exec.CommandContext(context.Background(), "/usr/bin/df")
	df, err := cmd.CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("/usr/bin/df failed. err=%w", err)
	}

	return &AdminStat{
		ID:       id,
		Hostname: hostname,
		VMStat:   string(vmstat),
		MemInfo:  strings.Join(linesMemInfo, "\n"),
		DF:       string(df),
	}, nil
}
