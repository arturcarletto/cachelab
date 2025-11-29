package com.cachelab.metrics;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "cache_metrics")
public class CacheMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String endpointName;

    private String cacheKey;

    private boolean cacheHit;

    private long latencyMs;

    private Long dbLatencyMs;

    private String scenario;

    private Instant createdAt;

    /**
     * Indica se o cache estava habilitado para o endpoint naquele momento.
     * true  = cache habilitado (caminho via CacheLab)
     * false = cache desabilitado (baseline)
     * null  = desconhecido/legado
     */
    private Boolean cacheEnabled;

    public CacheMetric() {
    }

    public Long getId() {
        return id;
    }

    public String getEndpointName() {
        return endpointName;
    }

    public String getCacheKey() {
        return cacheKey;
    }

    public boolean isCacheHit() {
        return cacheHit;
    }

    public long getLatencyMs() {
        return latencyMs;
    }

    public Long getDbLatencyMs() {
        return dbLatencyMs;
    }

    public String getScenario() {
        return scenario;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Boolean getCacheEnabled() {
        return cacheEnabled;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setEndpointName(String endpointName) {
        this.endpointName = endpointName;
    }

    public void setCacheKey(String cacheKey) {
        this.cacheKey = cacheKey;
    }

    public void setCacheHit(boolean cacheHit) {
        this.cacheHit = cacheHit;
    }

    public void setLatencyMs(long latencyMs) {
        this.latencyMs = latencyMs;
    }

    public void setDbLatencyMs(Long dbLatencyMs) {
        this.dbLatencyMs = dbLatencyMs;
    }

    public void setScenario(String scenario) {
        this.scenario = scenario;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public void setCacheEnabled(Boolean cacheEnabled) {
        this.cacheEnabled = cacheEnabled;
    }
}
