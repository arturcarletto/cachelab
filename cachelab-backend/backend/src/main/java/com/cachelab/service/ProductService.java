package com.cachelab.service;

import com.cachelab.cache.CacheKeyBuilder;
import com.cachelab.cache.CacheLab;
import com.cachelab.config.CacheConfigProperties;
import com.cachelab.domain.Product;
import com.cachelab.metrics.CacheMetric;
import com.cachelab.metrics.CacheMetricsService;
import com.cachelab.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class ProductService {

    private final ProductRepository repository;
    private final CacheLab cacheLab;
    private final CacheConfigProperties cacheConfigProperties;
    private final CacheMetricsService metricsService;

    public ProductService(ProductRepository repository,
                          CacheLab cacheLab,
                          CacheConfigProperties cacheConfigProperties,
                          CacheMetricsService metricsService) {
        this.repository = repository;
        this.cacheLab = cacheLab;
        this.cacheConfigProperties = cacheConfigProperties;
        this.metricsService = metricsService;
    }

    public Product findById(Long id) {
        return findById(id, null, null);
    }

    public Product findById(Long id, String cacheMode, String scenario) {
        String scenarioName = (scenario != null && !scenario.isBlank())
                ? scenario
                : null;

        boolean disableCache = "off".equalsIgnoreCase(cacheMode);

        CacheConfigProperties.EndpointCacheConfig endpointCfg =
                cacheConfigProperties.getEndpoints().get("products-by-id");

        boolean cacheEnabled = endpointCfg != null && endpointCfg.isEnabled() && !disableCache;

        if (!cacheEnabled) {
            long start = System.currentTimeMillis();
            long dbStart = System.currentTimeMillis();
            Product product = findProductFromDb(id);
            long dbLatency = System.currentTimeMillis() - dbStart;
            long totalLatency = System.currentTimeMillis() - start;

            CacheMetric metric = new CacheMetric();
            metric.setEndpointName("products-by-id");
            metric.setCacheKey(CacheKeyBuilder.productById(id));
            metric.setCacheHit(false);
            metric.setLatencyMs(totalLatency);
            metric.setDbLatencyMs(dbLatency);
            metric.setScenario(scenarioName);
            metric.setCreatedAt(Instant.now());
            metric.setCacheEnabled(false);

            metricsService.recordMetric(metric);

            return product;
        }

        String key = CacheKeyBuilder.productById(id);
        long ttlSeconds = endpointCfg.getTtlSeconds();
        Duration ttl = Duration.ofSeconds(ttlSeconds > 0 ? ttlSeconds : 60);

        return cacheLab.getOrSetWithMetrics(
                "products-by-id",
                key,
                ttl,
                Product.class,
                () -> findProductFromDb(id),
                scenarioName
        );
    }

    public Product create(Product product) {
        return repository.save(product);
    }

    private Product findProductFromDb(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
    }
}
