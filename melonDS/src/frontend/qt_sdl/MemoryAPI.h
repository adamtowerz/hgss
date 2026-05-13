/*
    HGSS Nuzlocke Tracker - Memory API
    Exposes a REST endpoint on localhost:8765 for reading NDS RAM.
*/

#pragma once

#include <thread>
#include <atomic>
#include <functional>
#include <cstdint>

namespace melonDS { class NDS; }

class MemoryAPI
{
public:
    // ndsProvider is called on each request to get the current NDS instance (may return null)
    explicit MemoryAPI(std::function<melonDS::NDS*()> ndsProvider, int port = 8765);
    ~MemoryAPI();

    void start();
    void stop();
    bool isRunning() const { return running; }

private:
    void serverThread();

    std::function<melonDS::NDS*()> ndsProvider;
    int port;
    std::atomic<bool> running{false};
    std::thread thread;
};
