.DEFAULT_GOAL := help
.PHONY: help e2e-stack e2e-stack-down

# Simulator lama (perspective-fms), dikunci ke commit yang diikuti fms-fe. Image lokal juga boleh, mis. hasil
# `docker compose build simulator` di perspective-fms: SIM_IMAGE=nama-image:tag make e2e-stack
SIM_IMAGE ?= ghcr.io/perspective-team/perspective-fms-simulator:sha-6c092b5
SIM_CONTAINER := fms-fe-e2e-sim
# <site>:<nomor Redis>, sama dengan `make site-list` di ../fms-be. Simulator menolak nomor yang salah
SIM_SITES ?= mbma:1 wbn:2
FMS_API_URL ?= http://127.0.0.1:4000
# Postgres dan Redis fms-be (make dev di ../fms-be), dilihat dari dalam container lewat host.docker.internal
SIM_DB_HOST ?= host.docker.internal
SIM_DB_PORT ?= 5442
SIM_DB_NAME ?= fms_app
# Password akun fms_site_<id>, sama dengan FMS_DB_PASSWORD_<ID> di .env fms-be
SIM_DB_PASSWORD ?= fms_dev_pw
# Tanpa nomor database di ujungnya, simulator menolaknya
SIM_REDIS_URL ?= redis://host.docker.internal:6390

help: ## Tampilkan daftar ini
	@grep -E '^[a-zA-Z0-9_./-]+:.*## ' $(firstword $(MAKEFILE_LIST)) | awk -F':.*## ' '{printf "  %-16s %s\n", $$1, $$2}'

e2e-stack: ## Satu simulator lama per site (SIM_SITES) ke Postgres/Redis fms-be lalu pnpm dev dengan Demo Panel (butuh make dev di ../fms-be)
	@set -e; for s in $(SIM_SITES); do \
	  id=$${s%%:*}; name=$(SIM_CONTAINER)-$$id; pw=FMS_DB_PASSWORD_$$(echo $$id | tr a-z A-Z); \
	  docker rm -f $$name >/dev/null 2>&1 || true; \
	  docker run -d --name $$name -e TZ=UTC -e FMS_SITE=$$id -e FMS_REDIS_DB=$${s##*:} \
	    -e FMS_DB_HOST=$(SIM_DB_HOST) -e FMS_DB_PORT=$(SIM_DB_PORT) -e FMS_DB_NAME=$(SIM_DB_NAME) \
	    -e $$pw=$(SIM_DB_PASSWORD) -e REDIS_URL=$(SIM_REDIS_URL) $(SIM_IMAGE); \
	done
	FMS_API_URL=$(FMS_API_URL) DEMO_PANEL_ENABLED=true pnpm dev

e2e-stack-down: ## Hapus container simulator e2e site di SIM_SITES (fms-be dan demo lama tidak disentuh)
	docker rm -f $(foreach s,$(SIM_SITES),$(SIM_CONTAINER)-$(firstword $(subst :, ,$(s))))
