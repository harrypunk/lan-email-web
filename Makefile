IMAGE ?= lan-mail
VERSION ?= 1.0.0
DOCKER ?= docker

.PHONY: image

image:
	$(DOCKER) build --tag $(IMAGE):$(VERSION) --tag $(IMAGE):latest .
