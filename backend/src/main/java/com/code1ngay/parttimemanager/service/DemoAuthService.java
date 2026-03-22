package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.model.entity.Store;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.repository.UserAccountRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class DemoAuthService {
    private static final String TOKEN_PREFIX = "demo-token-";

    private final UserAccountRepository userRepository;

    public UserAccount requireCurrentUser(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (!StringUtils.hasText(header) || !header.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Chưa đăng nhập hoặc token không hợp lệ.");
        }

        String token = header.substring(7).trim();
        if (!token.startsWith(TOKEN_PREFIX)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ.");
        }

        Long userId;
        try {
            userId = Long.parseLong(token.substring(TOKEN_PREFIX.length()));
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ.");
        }

        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Người dùng không tồn tại."));
        if (Boolean.FALSE.equals(user.getActive())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa.");
        }
        return user;
    }

    public void requireAdmin(UserAccount user) {
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này.");
        }
    }

    public Set<Long> managedStoreIds(UserAccount user) {
        Set<Long> ids = new LinkedHashSet<>();
        if (user == null || user.getRole() != Role.ADMIN || user.getManagedStores() == null) {
            return ids;
        }
        for (Store store : user.getManagedStores()) {
            if (store != null && store.getId() != null && Boolean.TRUE.equals(store.getActive())) {
                ids.add(store.getId());
            }
        }
        return ids;
    }

    public void requireManageStore(UserAccount user, Long storeId) {
        requireAdmin(user);
        if (storeId == null || !managedStoreIds(user).contains(storeId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền quản lý cửa hàng này.");
        }
    }
}
