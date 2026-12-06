package com.example.farmersApp.master.repositories;

import com.example.farmersApp.master.models.ContactDetails;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ContactDetailsRepository extends JpaRepository<ContactDetails, String> {

    boolean existsByEmailIdIgnoreCase(String emailId);

    Optional<ContactDetails> findFirstByEmailIdIgnoreCase(String emailId);
}
