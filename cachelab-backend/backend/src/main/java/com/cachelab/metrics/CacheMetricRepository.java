package com.cachelab.metrics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface CacheMetricRepository extends JpaRepository<CacheMetric, Long> {

    @Modifying
    @Transactional
    long deleteByScenario(String scenario);

    @Modifying
    @Transactional
    long deleteByEndpointNameAndScenario(String endpointName, String scenario);

    List<CacheMetric> findByScenario(String scenario);

    List<CacheMetric> findByEndpointNameAndScenario(String endpointName, String scenario);
}
