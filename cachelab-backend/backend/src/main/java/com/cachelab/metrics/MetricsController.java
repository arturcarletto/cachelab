package com.cachelab.metrics;

import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/cachelab/metrics")
public class MetricsController {

    private final CacheMetricRepository repository;

    public MetricsController(CacheMetricRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/raw")
    public List<CacheMetric> getAll() {
        return repository.findAll();
    }

    @GetMapping("/summary")
    public List<Map<String, Object>> summary() {
        List<CacheMetric> all = repository.findAll();

        // Mostra apenas cenários explícitos criados pelo testador:
        // ignora cenários nulos, vazios ou com nome "default"
        List<CacheMetric> filtered = all.stream()
                .filter(m -> {
                    String s = m.getScenario();
                    return s != null && !s.isBlank() && !"default".equalsIgnoreCase(s);
                })
                .collect(Collectors.toList());

        return filtered.stream()
                .collect(Collectors.groupingBy(m -> m.getEndpointName() + "|" + m.getScenario()))
                .entrySet().stream()
                .map(entry -> {
                    String key = entry.getKey();
                    String[] parts = key.split("\\|", 2);
                    String endpoint = parts.length > 0 ? parts[0] : "";
                    String scenario = parts.length > 1 ? parts[1] : "";

                    List<CacheMetric> metrics = entry.getValue();
                    long count = metrics.size();
                    long hits = metrics.stream().filter(CacheMetric::isCacheHit).count();
                    long misses = count - hits;
                    double hitRate = count == 0 ? 0.0 : (hits * 100.0 / count);

                    long[] latencies = metrics.stream()
                            .mapToLong(CacheMetric::getLatencyMs)
                            .sorted()
                            .toArray();

                    double avgLatency = metrics.stream()
                            .mapToLong(CacheMetric::getLatencyMs)
                            .average()
                            .orElse(0.0);

                    long maxLatency = latencies.length == 0 ? 0L : latencies[latencies.length - 1];

                    boolean anyOn = metrics.stream()
                            .anyMatch(m -> Boolean.TRUE.equals(m.getCacheEnabled()));
                    boolean anyOff = metrics.stream()
                            .anyMatch(m -> Boolean.FALSE.equals(m.getCacheEnabled()));

                    String cacheMode;
                    if (anyOn && !anyOff) {
                        cacheMode = "ON";
                    } else if (anyOff && !anyOn) {
                        cacheMode = "OFF";
                    } else if (anyOn && anyOff) {
                        cacheMode = "MIXED";
                    } else {
                        cacheMode = "UNKNOWN";
                    }

                    Map<String, Object> map = new HashMap<>();
                    map.put("endpoint", endpoint);
                    map.put("scenario", scenario);
                    map.put("cacheMode", cacheMode);
                    map.put("requests", count);
                    map.put("hits", hits);
                    map.put("misses", misses);
                    map.put("hitRate", hitRate);
                    map.put("avgLatencyMs", avgLatency);
                    map.put("maxLatencyMs", maxLatency);
                    return map;
                })
                .sorted(Comparator.comparing((Map<String, Object> m) -> (String) m.get("endpoint"))
                        .thenComparing(m -> (String) m.get("scenario")))
                .collect(Collectors.toList());
    }

    @DeleteMapping("/scenario")
    public Map<String, Object> deleteScenario(
            @RequestParam("scenario") String scenario,
            @RequestParam(value = "endpoint", required = false) String endpoint
    ) {
        long deleted;
        if (endpoint != null && !endpoint.isBlank()) {
            deleted = repository.deleteByEndpointNameAndScenario(endpoint, scenario);
        } else {
            deleted = repository.deleteByScenario(scenario);
        }
        Map<String, Object> resp = new HashMap<>();
        resp.put("scenario", scenario);
        resp.put("endpoint", endpoint);
        resp.put("deleted", deleted);
        return resp;
    }

    @PostMapping("/scenario/rename")
    public Map<String, Object> renameScenario(@RequestBody RenameScenarioRequest request) {
        String oldScenario = request.getOldScenario();
        String newScenario = request.getNewScenario();
        String endpoint = request.getEndpoint();

        if (oldScenario == null || oldScenario.isBlank() ||
                newScenario == null || newScenario.isBlank()) {
            Map<String, Object> resp = new HashMap<>();
            resp.put("updated", 0L);
            resp.put("message", "oldScenario e newScenario são obrigatórios");
            return resp;
        }

        List<CacheMetric> metrics;
        if (endpoint != null && !endpoint.isBlank()) {
            metrics = repository.findByEndpointNameAndScenario(endpoint, oldScenario);
        } else {
            metrics = repository.findByScenario(oldScenario);
        }

        metrics.forEach(m -> m.setScenario(newScenario));
        repository.saveAll(metrics);

        Map<String, Object> resp = new HashMap<>();
        resp.put("oldScenario", oldScenario);
        resp.put("newScenario", newScenario);
        resp.put("endpoint", endpoint);
        resp.put("updated", (long) metrics.size());
        return resp;
    }

    public static class RenameScenarioRequest {
        private String oldScenario;
        private String newScenario;
        private String endpoint;

        public String getOldScenario() {
            return oldScenario;
        }

        public void setOldScenario(String oldScenario) {
            this.oldScenario = oldScenario;
        }

        public String getNewScenario() {
            return newScenario;
        }

        public void setNewScenario(String newScenario) {
            this.newScenario = newScenario;
        }

        public String getEndpoint() {
            return endpoint;
        }

        public void setEndpoint(String endpoint) {
            this.endpoint = endpoint;
        }
    }
}
