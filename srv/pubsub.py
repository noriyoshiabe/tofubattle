import os
import sys
from google.cloud import pubsub_v1

project_id = "local"

match sys.argv[1]:
    case "create":
        name = sys.argv[2]

        publisher = pubsub_v1.PublisherClient()
        subscriber = pubsub_v1.SubscriberClient()

        topic_path = publisher.topic_path(project_id, name)
        subscription_path = subscriber.subscription_path(project_id, name)

        publisher.create_topic(
            request={
                "name": topic_path,
            }
        )

        subscription = subscriber.create_subscription(
            request={
                "name": subscription_path,
                "topic": topic_path,
            }
        )
    case "pull":
        name = sys.argv[2]

        subscriber = pubsub_v1.SubscriberClient()
        subscription_path = subscriber.subscription_path(project_id, name)

        while True:
            response = subscriber.pull(
                request={
                    "subscription": subscription_path,
                    "max_messages": 100,
                },
                timeout=1.0
            )

            if not response.received_messages:
                break

            ack_ids = []

            for received_message in response.received_messages:
                print(received_message.message.data.decode('utf-8'))
                ack_ids.append(received_message.ack_id)

            if ack_ids:
                subscriber.acknowledge(
                    request={
                        "subscription": subscription_path,
                        "ack_ids": ack_ids,
                    }
                )
