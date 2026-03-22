package com.code1ngay.parttimemanager.dto;

import com.code1ngay.parttimemanager.model.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class LoginResponse {
    private Long userId;
    private String username;
    private String fullName;
    private Role role;
    private String token;
}

