/*
    HGSS Nuzlocke Tracker - Memory API
    REST endpoints:
      GET  /status               -> {"running": true}
      POST /memory/read          -> body: {"reads":[{"addr":0x02000000,"len":100}, ...]}
                                 <- {"results":[{"addr":0x02000000,"data":"<hex>"},...]}
      GET  /memory/read?addr=0x02000000&len=100
                                 <- {"addr":0x02000000,"data":"<hex>"}
      GET  /rom/read?offset=0&len=100
                                 <- {"offset":0,"len":100,"data":"<hex>"}
      GET  /rom/info
                                 <- {"size":N,"inserted":true}
*/

#include "httplib.h"
#include "MemoryAPI.h"
#include "NDS.h"
#include <cstring>
#include <sstream>
#include <iomanip>

static std::string toHex(const uint8_t* data, size_t len)
{
    std::ostringstream ss;
    for (size_t i = 0; i < len; i++)
        ss << std::hex << std::setw(2) << std::setfill('0') << (int)data[i];
    return ss.str();
}

// Minimal JSON helpers — avoids pulling in a full JSON library
static std::string jsonError(const std::string& msg)
{
    return "{\"error\":\"" + msg + "\"}";
}

static bool parseHexAddr(const std::string& s, uint32_t& out)
{
    try {
        out = (uint32_t)std::stoull(s, nullptr, 0);
        return true;
    } catch (...) { return false; }
}

MemoryAPI::MemoryAPI(std::function<melonDS::NDS*()> ndsProvider, int port)
    : ndsProvider(std::move(ndsProvider)), port(port)
{}

MemoryAPI::~MemoryAPI()
{
    stop();
}

void MemoryAPI::start()
{
    if (running) return;
    running = true;
    thread = std::thread(&MemoryAPI::serverThread, this);
}

void MemoryAPI::stop()
{
    running = false;
    if (thread.joinable()) thread.join();
}

void MemoryAPI::serverThread()
{
    httplib::Server svr;

    // CORS for localhost tracker
    svr.set_default_headers({
        {"Access-Control-Allow-Origin", "*"},
        {"Access-Control-Allow-Methods", "GET, POST, OPTIONS"},
        {"Access-Control-Allow-Headers", "Content-Type"},
    });
    svr.Options(".*", [](const httplib::Request&, httplib::Response& res) {
        res.status = 204;
    });

    svr.Get("/status", [this](const httplib::Request&, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        std::string body = nds
            ? "{\"running\":true,\"console\":\"NDS\"}"
            : "{\"running\":false}";
        res.set_content(body, "application/json");
    });

    // GET /memory/read?addr=0x02000000&len=256
    svr.Get("/memory/read", [this](const httplib::Request& req, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        if (!nds) { res.status = 503; res.set_content(jsonError("emulator not running"), "application/json"); return; }

        auto addrStr = req.get_param_value("addr");
        auto lenStr  = req.get_param_value("len");
        if (addrStr.empty() || lenStr.empty()) {
            res.status = 400; res.set_content(jsonError("missing addr or len"), "application/json"); return;
        }

        uint32_t addr = 0; size_t len = 0;
        if (!parseHexAddr(addrStr, addr)) { res.status = 400; res.set_content(jsonError("bad addr"), "application/json"); return; }
        try { len = std::stoul(lenStr, nullptr, 0); } catch(...) { res.status = 400; res.set_content(jsonError("bad len"), "application/json"); return; }

        if (len == 0 || len > 0x10000) { res.status = 400; res.set_content(jsonError("len must be 1..65536"), "application/json"); return; }

        std::vector<uint8_t> buf(len);
        for (size_t i = 0; i < len; i++) {
            uint32_t a = (addr + i) & nds->MainRAMMask;
            if (a < nds->MainRAMMaxSize)
                buf[i] = nds->MainRAM[a];
            else
                buf[i] = 0;
        }

        std::ostringstream json;
        json << "{\"addr\":" << addr << ",\"data\":\"" << toHex(buf.data(), len) << "\"}";
        res.set_content(json.str(), "application/json");
    });

    // POST /memory/read  body: {"reads":[{"addr":N,"len":N},...]}
    svr.Post("/memory/read", [this](const httplib::Request& req, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        if (!nds) { res.status = 503; res.set_content(jsonError("emulator not running"), "application/json"); return; }

        // Minimal JSON parser for our specific shape
        // Format: {"reads":[{"addr":NNNN,"len":NNN},...]}
        const std::string& body = req.body;
        std::ostringstream out;
        out << "{\"results\":[";

        // Find all addr/len pairs
        bool first = true;
        size_t pos = 0;
        while ((pos = body.find("\"addr\"", pos)) != std::string::npos) {
            pos += 6;
            while (pos < body.size() && (body[pos] == ':' || body[pos] == ' ')) pos++;
            size_t addrEnd = body.find_first_of(",}", pos);
            uint32_t addr = 0;
            try { addr = (uint32_t)std::stoull(body.substr(pos, addrEnd - pos)); } catch(...) { continue; }

            size_t lenPos = body.find("\"len\"", pos);
            if (lenPos == std::string::npos) continue;
            lenPos += 5;
            while (lenPos < body.size() && (body[lenPos] == ':' || body[lenPos] == ' ')) lenPos++;
            size_t lenEnd = body.find_first_of(",}", lenPos);
            size_t len = 0;
            try { len = std::stoul(body.substr(lenPos, lenEnd - lenPos)); } catch(...) { continue; }

            if (len == 0 || len > 0x10000) continue;

            std::vector<uint8_t> buf(len);
            for (size_t i = 0; i < len; i++) {
                uint32_t a = (addr + i) & nds->MainRAMMask;
                if (a < nds->MainRAMMaxSize) buf[i] = nds->MainRAM[a];
                else buf[i] = 0;
            }

            if (!first) out << ",";
            first = false;
            out << "{\"addr\":" << addr << ",\"data\":\"" << toHex(buf.data(), len) << "\"}";
            pos = lenEnd;
        }

        out << "]}";
        res.set_content(out.str(), "application/json");
    });

    // GET /rom/info
    svr.Get("/rom/info", [this](const httplib::Request&, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        if (!nds) { res.status = 503; res.set_content(jsonError("emulator not running"), "application/json"); return; }
        auto* cart = nds->GetNDSCart();
        if (!cart) {
            res.set_content("{\"inserted\":false,\"size\":0}", "application/json");
            return;
        }
        std::ostringstream json;
        json << "{\"inserted\":true,\"size\":" << cart->GetROMLength() << "}";
        res.set_content(json.str(), "application/json");
    });

    // GET /rom/read?offset=0&len=256
    svr.Get("/rom/read", [this](const httplib::Request& req, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        if (!nds) { res.status = 503; res.set_content(jsonError("emulator not running"), "application/json"); return; }
        auto* cart = nds->GetNDSCart();
        if (!cart) { res.status = 503; res.set_content(jsonError("no cart inserted"), "application/json"); return; }

        auto offsetStr = req.get_param_value("offset");
        auto lenStr    = req.get_param_value("len");
        if (offsetStr.empty() || lenStr.empty()) {
            res.status = 400; res.set_content(jsonError("missing offset or len"), "application/json"); return;
        }

        uint32_t offset = 0; size_t len = 0;
        try { offset = (uint32_t)std::stoull(offsetStr, nullptr, 0); } catch(...) { res.status = 400; res.set_content(jsonError("bad offset"), "application/json"); return; }
        try { len = std::stoul(lenStr, nullptr, 0); } catch(...) { res.status = 400; res.set_content(jsonError("bad len"), "application/json"); return; }

        if (len == 0 || len > 0x100000) { res.status = 400; res.set_content(jsonError("len must be 1..1048576"), "application/json"); return; }

        const uint8_t* rom = cart->GetROM();
        uint32_t romSize   = cart->GetROMLength();

        if (offset >= romSize) { res.status = 400; res.set_content(jsonError("offset out of range"), "application/json"); return; }

        size_t available = romSize - offset;
        if (len > available) len = available;

        std::ostringstream json;
        json << "{\"offset\":" << offset << ",\"len\":" << len
             << ",\"data\":\"" << toHex(rom + offset, len) << "\"}";
        res.set_content(json.str(), "application/json");
    });

    // POST /rom/read  body: {"reads":[{"offset":N,"len":N,"label":"optional"},...]}
    svr.Post("/rom/read", [this](const httplib::Request& req, httplib::Response& res) {
        melonDS::NDS* nds = ndsProvider();
        if (!nds) { res.status = 503; res.set_content(jsonError("emulator not running"), "application/json"); return; }
        auto* cart = nds->GetNDSCart();
        if (!cart) { res.status = 503; res.set_content(jsonError("no cart inserted"), "application/json"); return; }

        const uint8_t* rom = cart->GetROM();
        uint32_t romSize   = cart->GetROMLength();

        const std::string& body = req.body;
        std::ostringstream out;
        out << "{\"results\":[";

        bool first = true;
        size_t pos = 0;
        while ((pos = body.find("\"offset\"", pos)) != std::string::npos) {
            pos += 8;
            while (pos < body.size() && (body[pos] == ':' || body[pos] == ' ')) pos++;
            size_t offEnd = body.find_first_of(",}", pos);
            uint32_t offset = 0;
            try { offset = (uint32_t)std::stoull(body.substr(pos, offEnd - pos)); } catch(...) { continue; }

            size_t lenPos = body.find("\"len\"", pos);
            if (lenPos == std::string::npos) continue;
            lenPos += 5;
            while (lenPos < body.size() && (body[lenPos] == ':' || body[lenPos] == ' ')) lenPos++;
            size_t lenEnd = body.find_first_of(",}", lenPos);
            size_t len = 0;
            try { len = std::stoul(body.substr(lenPos, lenEnd - lenPos)); } catch(...) { continue; }

            if (len == 0 || len > 0x100000 || offset >= romSize) { pos = lenEnd; continue; }
            size_t available = romSize - offset;
            if (len > available) len = available;

            if (!first) out << ",";
            first = false;
            out << "{\"offset\":" << offset << ",\"len\":" << len
                << ",\"data\":\"" << toHex(rom + offset, len) << "\"}";
            pos = lenEnd;
        }

        out << "]}";
        res.set_content(out.str(), "application/json");
    });

    svr.listen("127.0.0.1", port);
}
