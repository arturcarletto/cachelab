package com.cachelab.web;

import com.cachelab.domain.Customer;
import com.cachelab.service.CustomerService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/customers")
public class CustomerController {

    private final CustomerService service;

    public CustomerController(CustomerService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    public Customer getById(
            @PathVariable Long id,
            @RequestParam(name = "cacheMode", required = false) String cacheMode,
            @RequestParam(name = "scenario", required = false) String scenario
    ) {
        return service.findById(id, cacheMode, scenario);
    }

    @PostMapping
    public Customer create(@RequestBody Customer customer) {
        return service.create(customer);
    }
}
