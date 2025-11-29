package com.cachelab;

import com.cachelab.config.CacheConfigProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(CacheConfigProperties.class)
public class CachelabApplication {

    public static void main(String[] args) {
        SpringApplication.run(CachelabApplication.class, args);
    }
}
