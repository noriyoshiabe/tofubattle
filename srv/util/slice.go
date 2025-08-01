package util

func Map[T any, R any](collection []T, convert func(item T) R) []R {
	results := make([]R, len(collection))
	for i := range collection {
		results[i] = convert(collection[i])
	}
	return results
}

func Filter[T any](collection []T, predicate func(item T) bool) []T {
	results := make([]T, 0, len(collection))
	for i := range collection {
		if predicate(collection[i]) {
			results = append(results, collection[i])
		}
	}
	return results
}

func Any[T any](collection []T, predicate func(item T) bool) bool {
	for i := range collection {
		if predicate(collection[i]) {
			return true
		}
	}
	return false
}

