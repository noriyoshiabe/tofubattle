package util

func Map[S any, R any](sources []S, fn func(source S) R) []R {
	results := make([]R, 0, len(sources))
	for _, source := range sources {
		results = append(results, fn(source))
	}
	return results
}
