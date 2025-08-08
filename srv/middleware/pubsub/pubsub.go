package pubsub

import (
	"context"
	"encoding/json"
	"os"
	"time"

	"cloud.google.com/go/pubsub"
)

var ctx = context.Background()
var client = (func() *pubsub.Client {
	projectID := os.Getenv("PUBSUB_PROJECT_ID")
	if projectID == "" {
		projectID = pubsub.DetectProjectID
	}
	c, _ := pubsub.NewClient(ctx, projectID)
	return c
})()

func Publish(topicID string, message interface{}) error {
	bytes, _ := json.Marshal(message)

	topic := client.Topic(topicID)
	topic.PublishSettings.Timeout = time.Second

	results := topic.Publish(ctx, &pubsub.Message{Data: bytes})
	_, err := results.Get(ctx)

	return err
}
