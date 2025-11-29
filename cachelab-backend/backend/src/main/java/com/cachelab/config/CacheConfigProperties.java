package com.cachelab.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.HashMap;
import java.util.Map;

@ConfigurationProperties(prefix = "cachelab")
public class CacheConfigProperties {

    private String scenario = "default";

    private Map<String, EndpointCacheConfig> endpoints = new HashMap<>();

    public String getScenario() {
        return scenario;
    }

    public void setScenario(String scenario) {
        this.scenario = scenario;
    }

    public Map<String, EndpointCacheConfig> getEndpoints() {
        return endpoints;
    }

    public void setEndpoints(Map<String, EndpointCacheConfig> endpoints) {
        this.endpoints = endpoints;
    }

    public static class EndpointCacheConfig {
        private boolean enabled;
        private long ttlSeconds;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public long getTtlSeconds() {
            return ttlSeconds;
        }

        public void setTtlSeconds(long ttlSeconds) {
            this.ttlSeconds = ttlSeconds;
        }
    }
}
