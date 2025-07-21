package ws

import (
	"tofu/model"
)

func (h *wsHandler) OnDisconnected(client *model.Client) {
	err := h.s.Match.WithLock(func() error {
		c, err := h.s.Client.FindByID(client.ID)
		h.TraceStoreError(err)

		if c != nil && c.MatchInfo.Waiting {
			err := h.s.Match.DeleteClientIDFromReception(c.MatchInfo.StageID)
			h.TraceStoreError(err)
		}

		return nil
	})

	h.TraceStoreError(err)

	h.leave(client)

	h.s.Client.Delete(client)
}
