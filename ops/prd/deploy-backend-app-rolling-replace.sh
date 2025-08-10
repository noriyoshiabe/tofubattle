#!/usr/bin/env bash

gcloud --project $PROJECT_ID compute instance-groups managed rolling-action replace tofu-$ENV-app
