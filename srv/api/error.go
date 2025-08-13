package api

import (
	"encoding/json"
	"net/http"

	"tofu/middleware/log"
)

type ErrorInfo struct {
	Message        string                 `json:"message"`
	Context        map[string]interface{} `json:"context"`
	ServiceContext map[string]interface{} `json:"serviceContext"`
}

func (h *apiHandler) Error(w http.ResponseWriter, r *http.Request) {
	decoder := json.NewDecoder(r.Body)

	var errorInfo ErrorInfo
	err := decoder.Decode(&errorInfo)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	log.Error(errorInfo.Message, "context", errorInfo.Context, "serviceContext", errorInfo.ServiceContext)
}
