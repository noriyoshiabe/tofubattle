package admin

import (
	_ "embed"
	"html/template"
	"net/http"

	"tofu/middleware/log"
)

//go:embed template/maintenance.html
var templateAdminMaintenance string

func (h *adminHandler) Maintenance(w http.ResponseWriter, r *http.Request) {
	isMaintenance, err := h.s.Maintenance.IsMaintenance()
	h.TraceStoreError(err)

	var current string
	var update string
	if isMaintenance {
		current = "ON"
		update = "OFF"
	} else {
		current = "OFF"
		update = "ON"
	}

	context := map[string]string{
		"current": current,
		"update":  update,
	}

	tmpl := template.New("tmpl")
	tmpl = template.Must(tmpl.Parse(templateLayout))
	tmpl = template.Must(tmpl.Parse(templateAdminMaintenance))

	err = tmpl.Execute(w, context)
	if err != nil {
		log.Error("tmpl.Execute() failed.", "err", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
}

func (h *adminHandler) MaintenanceUpdate(w http.ResponseWriter, r *http.Request) {
	isMaintenance, err := h.s.Maintenance.IsMaintenance()
	h.TraceStoreError(err)

	if isMaintenance {
		err := h.s.Maintenance.MaintenanceOff()
		h.TraceStoreError(err)

		if err != nil {
			log.Error("h.s.Maintenance.MaintenanceOff() failed.", "err", err)
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	} else {
		err := h.s.Maintenance.MaintenanceOn()
		h.TraceStoreError(err)

		if err != nil {
			log.Error("h.s.Maintenance.MaintenanceOn() failed.", "err", err)
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	w.Header().Set("location", "/admin/maintenance")
	w.WriteHeader(http.StatusMovedPermanently)
}
