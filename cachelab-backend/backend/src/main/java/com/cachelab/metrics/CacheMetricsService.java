package com.cachelab.metrics;

import org.springframework.stereotype.Service;

@Service
public class CacheMetricsService {

    private final CacheMetricRepository repository;

    public CacheMetricsService(CacheMetricRepository repository) {
        this.repository = repository;
    }

    public void recordMetric(CacheMetric metric) {
        repository.save(metric);
    }
}
