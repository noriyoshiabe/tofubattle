package admin

import (
	"fmt"
	"net/http"
	"os"
	"time"
)

func (h *adminHandler) Killmyself(w http.ResponseWriter, req *http.Request) {
	fmt.Fprintf(w, "I will kill myself after this response. Bye.")

	go func() {
		time.Sleep(1 * time.Second)
		os.Exit(0)
	}()
}
