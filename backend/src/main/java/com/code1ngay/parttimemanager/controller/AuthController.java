package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.dto.LoginRequest;
import com.code1ngay.parttimemanager.dto.LoginResponse;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.repository.UserAccountRepository;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final UserAccountRepository repo;
    private final DemoAuthService authService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        return repo.findByUsername(request.getUsername())
                .filter(u -> Boolean.TRUE.equals(u.getActive()))
                .filter(u -> u.getPassword().equals(request.getPassword()))
                .<ResponseEntity<?>>map(u -> ResponseEntity.ok(new LoginResponse(
                        u.getId(), u.getUsername(), u.getFullName(), u.getRole(), "demo-token-" + u.getId()
                )))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Sai tài khoản/mật khẩu hoặc tài khoản đã bị khóa"));
    }

    @GetMapping("/me")
    public UserAccount me(HttpServletRequest request) {
        return authService.requireCurrentUser(request);
    }
}
