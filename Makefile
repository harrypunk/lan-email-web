IMAGE ?= lan-mail
VERSION ?= 1.0.0
DOCKER ?= docker

.PHONY: image

image:
	$(DOCKER) build --build-arg VERSION=$(VERSION) --tag $(IMAGE):$(VERSION) --tag $(IMAGE):latest .
