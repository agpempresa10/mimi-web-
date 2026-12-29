package com.tienda.ropa.catalogo;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubfiltroRepo extends JpaRepository<Subfiltro, Long> {

    List<Subfiltro> findAllByOrderByIdAsc();
}
