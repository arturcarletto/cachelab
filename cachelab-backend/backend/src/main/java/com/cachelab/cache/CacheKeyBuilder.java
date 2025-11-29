package com.cachelab.cache;

public class CacheKeyBuilder {

    public static String productById(Long id) {
        return "product:" + id;
    }

    public static String customerById(Long id) {
        return "customer:" + id;
    }

    public static String orderById(Long id) {
        return "order:" + id;
    }
}
