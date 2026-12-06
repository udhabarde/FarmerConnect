package com.example.farmersApp.master.repositories;

import com.example.farmersApp.master.models.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids order by p.id")
    List<Product> findAllByIdInOrderByIdForUpdate(@Param("ids") Collection<Long> ids);

    /**
     * The catalog search. An empty filter is passed as "" (or a false flag for the prices) instead of null, because
     * PostgreSQL cannot work out the type of a null query parameter and the whole query would fail.
     */
    default Page<Product> searchCatalog(
            String search,
            String category,
            String productType,
            String city,
            String state,
            String pincode,
            java.math.BigDecimal minimumPrice,
            java.math.BigDecimal maximumPrice,
            boolean inStock,
            Pageable pageable) {
        return searchCatalogFiltered(
                emptyIfNull(search),
                emptyIfNull(category),
                emptyIfNull(productType),
                emptyIfNull(city),
                emptyIfNull(state),
                emptyIfNull(pincode),
                minimumPrice != null,
                minimumPrice == null ? java.math.BigDecimal.ZERO : minimumPrice,
                maximumPrice != null,
                maximumPrice == null ? java.math.BigDecimal.ZERO : maximumPrice,
                inStock,
                pageable);
    }

    private static String emptyIfNull(String value) {
        return value == null ? "" : value;
    }

    @EntityGraph(attributePaths = {"owner", "owner.address"})
    @Query(value = """
            select p from Product p
            left join p.owner seller
            left join seller.address sellerAddress
            where (:search = '' or lower(p.name) like lower(concat('%', :search, '%'))
                or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%')))
              and (:category = '' or lower(p.category) = lower(:category))
              and (:productType = '' or lower(coalesce(p.productType, p.category)) = lower(:productType))
              and (:city = '' or lower(sellerAddress.city) = lower(:city))
              and (:state = '' or lower(sellerAddress.state) = lower(:state))
              and (:pincode = '' or lower(sellerAddress.pincode) = lower(:pincode))
              and (:hasMinimumPrice = false or p.price >= :minimumPrice)
              and (:hasMaximumPrice = false or p.price <= :maximumPrice)
              and (:inStock = false or p.quantity > 0)
            """,
            countQuery = """
            select count(p) from Product p
            left join p.owner seller
            left join seller.address sellerAddress
            where (:search = '' or lower(p.name) like lower(concat('%', :search, '%'))
                or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%')))
              and (:category = '' or lower(p.category) = lower(:category))
              and (:productType = '' or lower(coalesce(p.productType, p.category)) = lower(:productType))
              and (:city = '' or lower(sellerAddress.city) = lower(:city))
              and (:state = '' or lower(sellerAddress.state) = lower(:state))
              and (:pincode = '' or lower(sellerAddress.pincode) = lower(:pincode))
              and (:hasMinimumPrice = false or p.price >= :minimumPrice)
              and (:hasMaximumPrice = false or p.price <= :maximumPrice)
              and (:inStock = false or p.quantity > 0)
            """)
    Page<Product> searchCatalogFiltered(
            @Param("search") String search,
            @Param("category") String category,
            @Param("productType") String productType,
            @Param("city") String city,
            @Param("state") String state,
            @Param("pincode") String pincode,
            @Param("hasMinimumPrice") boolean hasMinimumPrice,
            @Param("minimumPrice") java.math.BigDecimal minimumPrice,
            @Param("hasMaximumPrice") boolean hasMaximumPrice,
            @Param("maximumPrice") java.math.BigDecimal maximumPrice,
            @Param("inStock") boolean inStock,
            Pageable pageable);

    @Query("select distinct p.category from Product p order by p.category")
    List<String> findCatalogCategories();

    @Query("select distinct coalesce(p.productType, p.category) from Product p order by coalesce(p.productType, p.category)")
    List<String> findCatalogProductTypes();

    @Query("select distinct a.city from Product p join p.owner seller join seller.address a where a.city is not null order by a.city")
    List<String> findCatalogCities();

    @Query("select distinct a.state from Product p join p.owner seller join seller.address a where a.state is not null order by a.state")
    List<String> findCatalogStates();

    List<Product> findAllByOwnerUserIdOrderByUpdatedAtDesc(String ownerUserId);

    List<Product> findAllByOrderByUpdatedAtDesc();

    Optional<Product> findByIdAndOwnerUserId(Long id, String ownerUserId);
}