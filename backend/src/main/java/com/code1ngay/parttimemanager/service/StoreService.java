package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.model.entity.Store;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.repository.StoreRepository;
import com.code1ngay.parttimemanager.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class StoreService {
    private final StoreRepository repo;
    private final UserAccountRepository userRepository;

    public List<Store> findAll() {
        return repo.findAll().stream()
                .sorted(Comparator.comparing(Store::getName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public List<Store> findActive() {
        return repo.findByActiveTrue().stream()
                .sorted(Comparator.comparing(Store::getName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public List<Store> findByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) return List.of();
        return repo.findByIdIn(ids).stream()
                .sorted(Comparator.comparing(Store::getName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public Store findById(Long id) {
        return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Store not found"));
    }

    public List<Store> findVisibleStores(UserAccount actor) {
        if (actor != null && actor.getRole() == Role.ADMIN) {
            Set<Long> storeIds = actor.getManagedStores().stream()
                    .map(Store::getId)
                    .filter(java.util.Objects::nonNull)
                    .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
            return findByIds(storeIds);
        }
        return findActive();
    }

    public Store create(Store payload) {
        Store store = new Store();
        applyPayload(store, payload);
        Store saved = repo.save(store);
        assignStoreToAllAdmins(saved);
        return saved;
    }

    public Store update(Long id, Store payload) {
        Store store = findById(id);
        applyPayload(store, payload);
        return repo.save(store);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) throw new IllegalArgumentException("Store not found");
        repo.deleteById(id);
    }

    private void applyPayload(Store target, Store payload) {
        if (payload == null) throw new IllegalArgumentException("Store payload is required.");
        if (StringUtils.hasText(payload.getName())) {
            target.setName(payload.getName().trim());
        }
        target.setAddress(StringUtils.hasText(payload.getAddress()) ? payload.getAddress().trim() : null);
        if (payload.getActive() != null) target.setActive(payload.getActive());

        if (!StringUtils.hasText(target.getName())) {
            throw new IllegalArgumentException("Tên cửa hàng không được để trống.");
        }
        if (target.getActive() == null) target.setActive(true);
    }

    private void assignStoreToAllAdmins(Store store) {
        if (store == null || store.getId() == null) return;
        for (UserAccount user : userRepository.findAll()) {
            if (user.getRole() != Role.ADMIN) continue;
            if (user.getManagedStores() == null) user.setManagedStores(new LinkedHashSet<>());
            user.getManagedStores().add(store);
            userRepository.save(user);
        }
    }
}
