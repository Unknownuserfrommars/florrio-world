#pragma once

#include "net/http.hpp"

#include <chrono>
#include <functional>
#include <mutex>
#include <span>
#include <unordered_map>

namespace florr::net {

class RegistrationGuard {
 public:
  using Clock = std::chrono::steady_clock;
  using Entropy = std::function<void(std::span<unsigned char>)>;
  explicit RegistrationGuard(Entropy entropy = {});
  AccountResponse challenge(Clock::time_point now = Clock::now());
  std::optional<AccountResponse> consume(std::string_view id, std::string_view answer,
                                         Clock::time_point now = Clock::now());

 private:
  struct Entry {
    std::string answer;
    Clock::time_point expires{};
  };
  std::mutex mutex_;
  std::unordered_map<std::string, Entry> entries_;
  Clock::time_point next_cleanup_{};
  Entropy entropy_;
  void prune(Clock::time_point now);
};

}  // namespace florr::net
