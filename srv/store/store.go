package store

type Store struct {
	Client *ClientStore
	Match  *MatchStore
	Room   *RoomStore
}

func NewStore() *Store {
	return &Store{
		Client: &ClientStore{},
		Match:  &MatchStore{},
		Room:   &RoomStore{},
	}
}
