package com.example.farmersApp.services;

import com.example.farmersApp.dtos.RequestDecisionDto;
import com.example.farmersApp.dtos.RequestDecisionResponse;
import com.example.farmersApp.enums.VerificationStatus;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.repositories.RequestRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminRequestService {

    private static final Logger log = LoggerFactory.getLogger(AdminRequestService.class);
    private static final int MAX_REMARKS_LENGTH = 1000;

    private final RequestRepository requestRepository;
    private final MasterProvisioningService masterProvisioningService;
    private final Pg1RegistrationStatusService pg1RegistrationStatusService;

    public AdminRequestService(RequestRepository requestRepository,
                               MasterProvisioningService masterProvisioningService,
                               Pg1RegistrationStatusService pg1RegistrationStatusService) {
        this.requestRepository = requestRepository;
        this.masterProvisioningService = masterProvisioningService;
        this.pg1RegistrationStatusService = pg1RegistrationStatusService;
    }

    public RequestDecisionResponse decide(RequestDecisionDto decision) {
        if (decision == null || decision.getReqId() == null) {
            return failure("req_id is required.");
        }
        if (decision.getStatus() != VerificationStatus.APPROVED
                && decision.getStatus() != VerificationStatus.REJECTED) {
            return failure("status must be APPROVED or REJECTED.");
        }
        if (decision.getRemarks() != null && decision.getRemarks().length() > MAX_REMARKS_LENGTH) {
            return failure("Remarks must be " + MAX_REMARKS_LENGTH + " characters or fewer.");
        }

        Registration registration = requestRepository.findById(decision.getReqId())
                .orElse(null);
        if (registration == null) {
            return failure("Registration not found for req_id: " + decision.getReqId());
        }

        if (registration.getVerificationStatus() == VerificationStatus.APPROVED
                || registration.getVerificationStatus() == VerificationStatus.REJECTED) {
            return failure("Request has already been " + registration.getVerificationStatus() + ".");
        }

        if (registration.getVerificationStatus() != VerificationStatus.VERIFIED) {
            return failure("Only OTP-verified requests can be approved or rejected. Current status: "
                    + registration.getVerificationStatus());
        }

        if (decision.getStatus() == VerificationStatus.REJECTED) {
            Registration updated = pg1RegistrationStatusService.updateStatus(
                    decision.getReqId(), VerificationStatus.REJECTED, decision.getRemarks());
            return RequestDecisionResponse.builder()
                    .success(true)
                    .message("Request rejected.")
                    .requestId(updated.getRequestId())
                    .status(VerificationStatus.REJECTED)
                    .build();
        }

        MasterProvisioningService.ProvisionResult provisionResult =
                masterProvisioningService.provisionApprovedUser(registration);

        Registration updated;
        try {
            updated = pg1RegistrationStatusService.updateStatus(
                    registration.getRequestId(), VerificationStatus.APPROVED, decision.getRemarks());
        } catch (RuntimeException ex) {
            // pg1 and masterDb are separate databases, so this cannot be one transaction.
            log.error("User {} was created in masterDb but request {} could not be marked APPROVED in pg1",
                    provisionResult.userId(), registration.getRequestId(), ex);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "User " + provisionResult.userId() + " was created, but the request status could not be updated."
                            + " Note down the user ID and check the pg1 database.");
        }

        return RequestDecisionResponse.builder()
                .success(true)
                .message("Request approved. User created in masterDb.")
                .requestId(updated.getRequestId())
                .status(VerificationStatus.APPROVED)
                .userId(provisionResult.userId())
                .temporaryPassword(provisionResult.plainPassword())
                .build();
    }

    private RequestDecisionResponse failure(String message) {
        return RequestDecisionResponse.builder()
                .success(false)
                .message(message)
                .build();
    }
}
