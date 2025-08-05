FROM amd64/golang:1.24-alpine AS builder

WORKDIR /app

RUN --mount=type=bind,target=. go mod download
RUN --mount=type=bind,target=. go build -o /server

FROM amd64/alpine AS release

COPY --from=builder /server /server

ENTRYPOINT ["/server"]
