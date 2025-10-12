package main

import (
	"fmt"
	"os"
	"runtime"
	"strings"
)

var cwd = func() string {
	dir, _ := os.Getwd()
	return dir
}()

func __Trace(format string, a ...any) {
	_, file, line, _ := runtime.Caller(1)

	fmt.Printf("[TRACE:%s:%d] ", strings.Replace(file, cwd, "", 1), line)
	fmt.Printf(format, a...)
	fmt.Printf("\n")
}
