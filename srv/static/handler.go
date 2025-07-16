package static

import (
	"net/http"
	"os"
	"path"
)

type fileHandler struct {
	root http.FileSystem
	fs   http.Handler
}

func Handler() http.Handler {
	root := http.Dir(os.Getenv("STATIC_DIR"))

	return &fileHandler{
		root: root,
		fs:   http.FileServer(root),
	}
}

func (fh *fileHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if path.Ext(r.URL.Path) == "" {
		r.URL.Path = "/"
	}
	fh.fs.ServeHTTP(w, r)
}
