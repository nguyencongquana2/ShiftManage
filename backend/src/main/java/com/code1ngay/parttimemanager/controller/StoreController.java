package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.model.entity.Store;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.StoreService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stores")
@RequiredArgsConstructor
public class StoreController {
    private final StoreService service;
    private final DemoAuthService authService;

    @GetMapping
    public List<Store> list(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        return service.findVisibleStores(actor);
    }

    @PostMapping
    public Store create(@RequestBody Store payload, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.create(payload);
    }

    @PutMapping("/{id}")
    public Store update(@PathVariable Long id, @RequestBody Store payload, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.update(id, payload);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        service.delete(id);
    }
}

