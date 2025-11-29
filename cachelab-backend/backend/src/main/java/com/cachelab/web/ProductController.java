package com.cachelab.web;

import com.cachelab.domain.Product;
import com.cachelab.service.ProductService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/products")
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    public Product getById(
            @PathVariable Long id,
            @RequestParam(name = "cacheMode", required = false) String cacheMode,
            @RequestParam(name = "scenario", required = false) String scenario
    ) {
        return service.findById(id, cacheMode, scenario);
    }

    @PostMapping
    public Product create(@RequestBody Product product) {
        return service.create(product);
    }
}
