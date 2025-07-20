package util

func EmptySliceIfNil[T any](slice []T) []T {
	if slice == nil {
		return []T{}
	} else {
		return slice
	}
}
