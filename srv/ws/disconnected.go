package ws

import (
	"tofu/model"
)

func (h *wsHandler) OnDisconnected(client *model.Client) {
	if client.MatchInfo.Waiting {
		h.match.WithLock(func() {
			h.match.RemoveClientFromReception(client.MatchInfo.StageID)
		})
	}

	h.Leave(client, nil)

	client.Destroy()
}
