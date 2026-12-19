.PHONY: build dev test native
build:
	python3 package_kit.py

dev: build
	node local.mjs

native:
	$(CXX) -std=c++17 -O2 -Wall -Wextra -pthread cache/pocketkv.cpp -o cache/pocketkv

test: build native
	node --test tests/api.mjs tests/scout.mjs tests/pages.mjs tests/season.mjs
	node tests/stadium.mjs
	cd starter && python3 -B -m unittest -v
	python3 tests/cache_test.py
	python3 package_kit.py
