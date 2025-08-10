package admin

import (
	"fmt"
	"net/http"
	"time"
)

const AdminKillmyself = "killmyself"

func (h *adminHandler) OperationFlushDB(w http.ResponseWriter, r *http.Request) {
	status, err := h.s.FlushDB()
	h.TraceStoreError(err)
	fmt.Fprintf(w, status)
}

func (h *adminHandler) OperationKillmyself(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "I will kill myself after this response. Bye.")

	go func() {
		time.Sleep(time.Second)
		err := h.s.Admin.PublishMessage(AdminKillmyself, "")
		h.TraceStoreError(err)
	}()
}
