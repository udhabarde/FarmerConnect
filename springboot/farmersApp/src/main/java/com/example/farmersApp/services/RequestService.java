package com.example.farmersApp.services;

import com.example.farmersApp.enums.VerificationStatus;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.repositories.RequestRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class RequestService {

    private static final Logger log = LoggerFactory.getLogger(RequestService.class);

    // A PAN / e-mail that belongs to one of these requests cannot be registered again.
    // REJECTED and FAILED requests do not block, so those people can re-apply.
    private static final List<VerificationStatus> BLOCKING_STATUSES = List.of(
            VerificationStatus.PENDING,
            VerificationStatus.VERIFIED,
            VerificationStatus.APPROVED
    );

    private static final List<VerificationStatus> PENDING_REQUEST_STATUSES = List.of(
            VerificationStatus.PENDING,
            VerificationStatus.VERIFIED
    );

    private final RequestRepository requestRepository;
    private final OtpService otpService;
    private final AppUserRepository appUserRepository;

    public RequestService(RequestRepository requestRepository,
                          OtpService otpService,
                          AppUserRepository appUserRepository) {
        this.requestRepository = requestRepository;
        this.otpService = otpService;
        this.appUserRepository = appUserRepository;
    }

    public boolean isPanBlocked(String panNumber) {
        String normalizedPan = normalizePan(panNumber);
        if (normalizedPan == null) {
            return false;
        }
        if (requestRepository.existsByPanNumberIgnoreCaseAndVerificationStatusIn(normalizedPan, BLOCKING_STATUSES)) {
            return true;
        }
        return appUserRepository.existsByPanNumberIgnoreCase(normalizedPan);
    }

    public boolean isEmailBlocked(String emailId) {
        if (emailId == null || emailId.isBlank()) {
            return false;
        }
        return requestRepository.existsByEmailIdIgnoreCaseAndVerificationStatusIn(emailId.trim(), BLOCKING_STATUSES);
    }

    @Transactional(transactionManager = "pg1TransactionManager")
    public Registration saveRegistrationWithOtp(Registration registration, String phoneNumber) {
        registration.setPanNumber(normalizePan(registration.getPanNumber()));
        Registration savedRegistration = requestRepository.save(registration);

        String otp = otpService.generateOtp();
        otpService.saveOtp(savedRegistration.getRequestId(), phoneNumber, otp);

        return savedRegistration;
    }

    @Transactional(transactionManager = "pg1TransactionManager")
    public Registration processVerifiedRequest(Long requestId) {
        Registration registration = getRegistrationById(requestId);

        if (registration.getVerificationStatus() != VerificationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This request has already been processed (status: "
                            + registration.getVerificationStatus() + ").");
        }

        registration.setVerificationStatus(VerificationStatus.VERIFIED);
        Registration updatedRegistration = requestRepository.save(registration);
        log.info("Registration {} verified by OTP and is waiting for admin review", requestId);
        return updatedRegistration;
    }

    @Transactional(transactionManager = "pg1TransactionManager")
    public void markRequestAsFailed(Long requestId) {
        Registration registration = getRegistrationById(requestId);

        // Only a request that is still waiting for its OTP can fail.
        if (registration.getVerificationStatus() == VerificationStatus.PENDING) {
            registration.setVerificationStatus(VerificationStatus.FAILED);
            requestRepository.save(registration);
        }
    }

    public Registration getRegistrationById(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Registration not found with id: " + id));
    }

    public List<Registration> getAllRegistrations() {
        return requestRepository.findAll();
    }

    public List<Registration> getPendingRequests() {
        return requestRepository.findByVerificationStatusIn(PENDING_REQUEST_STATUSES);
    }

    public Optional<Registration> getLatestRequestByPan(String panNumber) {
        String normalizedPan = normalizePan(panNumber);
        if (normalizedPan == null) {
            return Optional.empty();
        }
        return requestRepository.findFirstByPanNumberIgnoreCaseOrderByRequestIdDesc(normalizedPan);
    }

    public void deleteRegistration(Long id) {
        if (!requestRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found with id: " + id);
        }
        requestRepository.deleteById(id);
    }

    public static String normalizePan(String panNumber) {
        if (panNumber == null || panNumber.isBlank()) {
            return null;
        }
        return panNumber.trim().toUpperCase();
    }
}
