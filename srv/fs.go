package main

import (
	"net/http"
	"path"
)

type fileHandler struct {
	root http.FileSystem
	fs   http.Handler
}

func FileServer(root http.FileSystem) http.Handler {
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
