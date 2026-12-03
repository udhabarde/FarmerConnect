package com.example.farmersApp.services;

import com.example.farmersApp.enums.VerificationStatus;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.repositories.RequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class Pg1RegistrationStatusService {

    private final RequestRepository requestRepository;

    public Pg1RegistrationStatusService(RequestRepository requestRepository) {
        this.requestRepository = requestRepository;
    }

    @Transactional(transactionManager = "pg1TransactionManager")
    public Registration updateStatus(Long requestId, VerificationStatus status, String remarks) {
        Registration registration = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Registration not found with id: " + requestId));
        registration.setVerificationStatus(status);
        registration.setRemarks(remarks);
        return requestRepository.save(registration);
    }
}
