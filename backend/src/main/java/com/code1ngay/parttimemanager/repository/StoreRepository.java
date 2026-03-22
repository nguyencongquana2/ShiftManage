package com.code1ngay.parttimemanager.repository;

import com.code1ngay.parttimemanager.model.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface StoreRepository extends JpaRepository<Store, Long> {
    List<Store> findByActiveTrue();
    List<Store> findByIdIn(Collection<Long> ids);
}

