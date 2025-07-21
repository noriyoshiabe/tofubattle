package ws

import (
	"tofu/model"
)

func (h *wsHandler) OnDisconnected(client *model.Client) {
	if client.MatchInfo.Waiting {
		h.s.Match.WithLock(func() {
			h.s.Match.DeleteClientIDFromReception(client.MatchInfo.StageID, client.ID)
		})
	}

	h.leave(client)

	h.s.Client.Delete(client)
}
