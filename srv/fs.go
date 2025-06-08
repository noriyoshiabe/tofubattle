package main

import (
	"net/http"
	"os"
	"path"
	"strings"
)

// Reffered to https://github.com/koron/go-spafs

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
	urlPath := r.URL.Path
	if !strings.HasPrefix(urlPath, "/") {
		urlPath = "/" + urlPath
	}

	f, err := fh.root.Open(urlPath)
	if err == nil {
		f.Close()
	}

	if err != nil && os.IsNotExist(err) {
		for urlPath != "/" {
			urlPath = strings.TrimSuffix(urlPath, "/")
			urlPath, _ := path.Split(urlPath)

			f, err := fh.root.Open(path.Join(urlPath, "index.html"))
			switch {
			case err == nil:
				f.Close()
				fallthrough
			case !os.IsNotExist(err):
				r.URL.Path = urlPath
				fh.fs.ServeHTTP(w, r)
				return
			}
		}
	}

	fh.fs.ServeHTTP(w, r)
}
