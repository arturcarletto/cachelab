package com.cachelab.cache;

import java.time.Duration;
import java.util.Optional;

public interface CacheService {

    <T> Optional<T> get(String key, Class<T> type);

    <T> void set(String key, Duration ttl, T value);

    void evict(String key);
}
