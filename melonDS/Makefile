JOBS ?= $(shell sysctl -n hw.logicalcpu 2>/dev/null || nproc)
BUILD_DIR := build

.PHONY: all configure

## Incremental build
all:
	$(MAKE) -C $(BUILD_DIR) -j$(JOBS)

## Re-run CMake then build (needed after adding new source files)
configure:
	cmake -S . -B $(BUILD_DIR)
	$(MAKE) -C $(BUILD_DIR) -j$(JOBS)
