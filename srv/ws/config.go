package ws

import (
	"tofu/model"
)

func (h *wsHandler) Config(client *model.Client, message *model.Message) bool {
	config, err := h.s.Config.LoadOrNew()
	h.TraceStoreError(err)

	h.SendMessage(client, config.ToMessage())
	return true
}
