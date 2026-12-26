.DEFAULT_GOAL := help
.PHONY: help e2e-stack e2e-stack-down

# Simulator lama (perspective-fms). Image lokal juga boleh, mis. hasil `docker compose build simulator` di
# perspective-fms: SIM_IMAGE=nama-image:tag make e2e-stack
SIM_IMAGE ?= ghcr.io/perspective-team/perspective-fms-simulator:latest
SIM_CONTAINER := fms-fe-e2e-sim
FMS_API_URL ?= http://127.0.0.1:4000
# Postgres dan Redis fms-be (make dev di ../fms-be), dilihat dari dalam container lewat host.docker.internal
SIM_DATABASE_URL ?= postgres://fms:fms_dev_pw@host.docker.internal:5442/fms?sslmode=disable
SIM_REDIS_URL ?= redis://host.docker.internal:6390/0

help: ## Tampilkan daftar ini
	@grep -E '^[a-zA-Z_./-]+:.*## ' $(firstword $(MAKEFILE_LIST)) | awk -F':.*## ' '{printf "  %-16s %s\n", $$1, $$2}'

e2e-stack: ## Simulator lama ke Postgres/Redis fms-be lalu pnpm dev dengan Demo Panel (butuh make dev di ../fms-be)
	docker rm -f $(SIM_CONTAINER) >/dev/null 2>&1 || true
	docker run -d --name $(SIM_CONTAINER) -e TZ=UTC -e DATABASE_URL=$(SIM_DATABASE_URL) -e REDIS_URL=$(SIM_REDIS_URL) $(SIM_IMAGE)
	FMS_API_URL=$(FMS_API_URL) DEMO_PANEL_ENABLED=true pnpm dev

e2e-stack-down: ## Hapus container simulator e2e (fms-be dan demo lama tidak disentuh)
	docker rm -f $(SIM_CONTAINER)
