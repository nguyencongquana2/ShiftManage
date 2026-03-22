package com.code1ngay.parttimemanager.repository;

import com.code1ngay.parttimemanager.model.entity.Shift;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ShiftRepository extends JpaRepository<Shift, Long> {
    List<Shift> findByStoreIdIn(Collection<Long> storeIds);
    List<Shift> findByStoreId(Long storeId);
}
