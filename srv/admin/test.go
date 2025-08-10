package admin

import (
	"bytes"
	"fmt"
	"net/http"
	"runtime"
	"runtime/debug"
)

func (h *adminHandler) TestCrash(w http.ResponseWriter, r *http.Request) {
	panic("Oops!!")
}

func (h *adminHandler) TestBusy(w http.ResponseWriter, r *http.Request) {
	h.inBusy = true
	go func() {
		for h.inBusy {
		}
	}()
}

func (h *adminHandler) TestBusyCancel(w http.ResponseWriter, r *http.Request) {
	h.inBusy = false
}

func (h *adminHandler) TestPressure(w http.ResponseWriter, r *http.Request) {
	bytes := bytes.Repeat([]byte("1"), 1024*1024*100)
	h.pressure = append(h.pressure, bytes)
	h.writeStat(w)
}

func (h *adminHandler) TestPressureCancel(w http.ResponseWriter, r *http.Request) {
	h.pressure = nil
	debug.FreeOSMemory()
	h.writeStat(w)
}

func (h *adminHandler) writeStat(w http.ResponseWriter) {
	var m runtime.MemStats
	runtime.ReadMemStats(&m)

	meg := uint64(1024 * 1024)
	fmt.Fprintf(w, "sys: %4d MB, alloc: %4d MB, idel: %4d MB, released: %4d MB, inuse: %4d MB\n",
		m.HeapSys/meg, m.HeapAlloc/meg, m.HeapIdle/meg, m.HeapReleased/meg, m.HeapInuse/meg)
}
