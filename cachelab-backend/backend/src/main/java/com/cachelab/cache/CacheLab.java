package com.cachelab.cache;

import com.cachelab.config.CacheConfigProperties;
import com.cachelab.metrics.CacheMetric;
import com.cachelab.metrics.CacheMetricsService;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.function.Supplier;

@Service
public class CacheLab {

    private final CacheService cacheService;
    private final CacheMetricsService metricsService;
    private final CacheConfigProperties cacheConfigProperties;

    public CacheLab(CacheService cacheService,
                    CacheMetricsService metricsService,
                    CacheConfigProperties cacheConfigProperties) {
        this.cacheService = cacheService;
        this.metricsService = metricsService;
        this.cacheConfigProperties = cacheConfigProperties;
    }

    public <T> T getOrSetWithMetrics(
            String endpointName,
            String key,
            Duration ttl,
            Class<T> type,
            Supplier<T> loader
    ) {
        return getOrSetWithMetrics(endpointName, key, ttl, type, loader, null);
    }

    public <T> T getOrSetWithMetrics(
            String endpointName,
            String key,
            Duration ttl,
            Class<T> type,
            Supplier<T> loader,
            String scenarioOverride
    ) {
        long start = System.currentTimeMillis();
        boolean hit;
        Long dbLatencyMs = null;
        T result;

        Optional<T> cached = cacheService.get(key, type);
        if (cached.isPresent()) {
            hit = true;
            result = cached.get();
        } else {
            hit = false;
            long dbStart = System.currentTimeMillis();
            result = loader.get();
            dbLatencyMs = System.currentTimeMillis() - dbStart;
            cacheService.set(key, ttl, result);
        }

        long totalLatency = System.currentTimeMillis() - start;

        CacheMetric metric = new CacheMetric();
        metric.setEndpointName(endpointName);
        metric.setCacheKey(key);
        metric.setCacheHit(hit);
        metric.setLatencyMs(totalLatency);
        metric.setDbLatencyMs(dbLatencyMs);
        metric.setCacheEnabled(true);
        String scenarioToUse = (scenarioOverride != null && !scenarioOverride.isBlank())
                ? scenarioOverride
                : null;
        metric.setScenario(scenarioToUse);
        metric.setCreatedAt(Instant.now());

        metricsService.recordMetric(metric);

        return result;
    }
}
