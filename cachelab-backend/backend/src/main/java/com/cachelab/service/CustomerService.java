package com.cachelab.service;

import com.cachelab.cache.CacheKeyBuilder;
import com.cachelab.cache.CacheLab;
import com.cachelab.config.CacheConfigProperties;
import com.cachelab.domain.Customer;
import com.cachelab.metrics.CacheMetric;
import com.cachelab.metrics.CacheMetricsService;
import com.cachelab.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class CustomerService {

    private final CustomerRepository repository;
    private final CacheLab cacheLab;
    private final CacheConfigProperties cacheConfigProperties;
    private final CacheMetricsService metricsService;

    public CustomerService(CustomerRepository repository,
                           CacheLab cacheLab,
                           CacheConfigProperties cacheConfigProperties,
                           CacheMetricsService metricsService) {
        this.repository = repository;
        this.cacheLab = cacheLab;
        this.cacheConfigProperties = cacheConfigProperties;
        this.metricsService = metricsService;
    }

    public Customer findById(Long id) {
        return findById(id, null, null);
    }

    public Customer findById(Long id, String cacheMode, String scenario) {
        String scenarioName = (scenario != null && !scenario.isBlank())
                ? scenario
                : null;

        boolean disableCache = "off".equalsIgnoreCase(cacheMode);

        CacheConfigProperties.EndpointCacheConfig endpointCfg =
                cacheConfigProperties.getEndpoints().get("customers-by-id");

        boolean cacheEnabled = endpointCfg != null && endpointCfg.isEnabled() && !disableCache;

        if (!cacheEnabled) {
            long start = System.currentTimeMillis();
            long dbStart = System.currentTimeMillis();
            Customer customer = findCustomerFromDb(id);
            long dbLatency = System.currentTimeMillis() - dbStart;
            long totalLatency = System.currentTimeMillis() - start;

            CacheMetric metric = new CacheMetric();
            metric.setEndpointName("customers-by-id");
            metric.setCacheKey(CacheKeyBuilder.customerById(id));
            metric.setCacheHit(false);
            metric.setLatencyMs(totalLatency);
            metric.setDbLatencyMs(dbLatency);
            metric.setScenario(scenarioName);
            metric.setCreatedAt(Instant.now());
            metric.setCacheEnabled(false);

            metricsService.recordMetric(metric);

            return customer;
        }

        String key = CacheKeyBuilder.customerById(id);
        long ttlSeconds = endpointCfg.getTtlSeconds();
        Duration ttl = Duration.ofSeconds(ttlSeconds > 0 ? ttlSeconds : 60);

        return cacheLab.getOrSetWithMetrics(
                "customers-by-id",
                key,
                ttl,
                Customer.class,
                () -> findCustomerFromDb(id),
                scenarioName
        );
    }

    public Customer create(Customer customer) {
        return repository.save(customer);
    }

    private Customer findCustomerFromDb(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Customer not found"));
    }
}
