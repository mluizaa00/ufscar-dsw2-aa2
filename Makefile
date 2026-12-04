.PHONY: dev back front install reset

dev: backend/node_modules frontend/node_modules
	$(MAKE) -j2 back front

back: backend/node_modules
	cd backend && npm start

front: frontend/node_modules
	cd frontend && npm run dev

install: backend/node_modules frontend/node_modules

reset:
	cd backend && npm run reset

backend/node_modules: backend/package.json
	cd backend && npm install
	touch $@

frontend/node_modules: frontend/package.json
	cd frontend && npm install
	touch $@
