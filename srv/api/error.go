package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"tofu/middleware/log"
)

type ErrorInfo struct {
	Message string `json:"message"`
	Stack   string `json:"stack"`
}

func (h *apiHandler) Error(w http.ResponseWriter, r *http.Request) {
	decoder := json.NewDecoder(r.Body)

	var errorInfo ErrorInfo
	err := decoder.Decode(&errorInfo)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	log.Error(fmt.Sprintf("[FRONT] %s", errorInfo.Message), "stack_trace", errorInfo.Stack)
}
