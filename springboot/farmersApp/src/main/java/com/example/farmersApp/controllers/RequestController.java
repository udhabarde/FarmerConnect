package com.example.farmersApp.controllers;

import com.example.farmersApp.dtos.OtpVerificationRequest;
import com.example.farmersApp.dtos.RegistrationRequest;
import com.example.farmersApp.dtos.RegistrationResponse;
import com.example.farmersApp.dtos.RequestStatusResponse;
import com.example.farmersApp.enums.VerificationStatus;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.services.BuyerAccountService;
import com.example.farmersApp.services.DocumentService;
import com.example.farmersApp.services.OtpService;
import com.example.farmersApp.services.RequestService;
import com.example.farmersApp.utils.PasswordUtil;
import com.example.farmersApp.validation.RegistrationValidator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.exception.SdkException;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public endpoints used while registering: submit a request, verify the OTP, check the status.
 * Everything that lists, reads or deletes requests lives in AdminController behind the admin login.
 */
@RestController
@RequestMapping("/api/v1")
public class RequestController {

    private static final Logger log = LoggerFactory.getLogger(RequestController.class);

    private final RequestService requestService;
    private final OtpService otpService;
    private final DocumentService documentService;
    private final BuyerAccountService buyerAccountService;

    public RequestController(RequestService requestService,
                             OtpService otpService,
                             DocumentService documentService,
                             BuyerAccountService buyerAccountService) {
        this.requestService = requestService;
        this.otpService = otpService;
        this.documentService = documentService;
        this.buyerAccountService = buyerAccountService;
    }

    @PostMapping(value = "/request", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<RegistrationResponse> addRequest(
            @RequestPart("registration") RegistrationRequest registrationRequest,
            @RequestPart(value = "panDocument", required = false) MultipartFile panDocument,
            @RequestPart(value = "bankDocument", required = false) MultipartFile bankDocument) {

        // Document ids are assigned by this server only, never taken from the client.
        registrationRequest.setPanDocumentId(null);
        registrationRequest.setBankDocumentId(null);
        registrationRequest.normalize();
        boolean buyer = registrationRequest.registersAsBuyer();

        // A buyer sends no documents; anything attached is ignored.
        if (buyer) {
            panDocument = null;
            bankDocument = null;
        }

        String validationError = RegistrationValidator.validate(registrationRequest);
        if (validationError != null) {
            return error(HttpStatus.BAD_REQUEST, validationError);
        }

        if (!otpService.isPhoneNumberValidForSms(registrationRequest.getPhoneNumber())) {
            return error(HttpStatus.BAD_REQUEST,
                    "Phone number must be in E.164 format when SMS delivery is enabled.");
        }

        if (requestService.isPanBlocked(registrationRequest.getPanNumber())) {
            return error(HttpStatus.CONFLICT, "PAN already exists");
        }

        if (requestService.isEmailBlocked(registrationRequest.getEmailId())) {
            return error(HttpStatus.CONFLICT, "Email is already used by another registration");
        }

        boolean hasPanDocument = panDocument != null && !panDocument.isEmpty();
        boolean hasBankDocument = bankDocument != null && !bankDocument.isEmpty();

        // Validate every upload before anything is stored.
        try {
            if (hasPanDocument) {
                documentService.validate(panDocument);
            }
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, "PAN document error: " + e.getMessage());
        }
        try {
            if (hasBankDocument) {
                documentService.validate(bankDocument);
            }
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, "Bank document error: " + e.getMessage());
        }

        String panDocumentId = null;
        String bankDocumentId = null;
        Registration savedRegistration;
        try {
            if (hasPanDocument) {
                panDocumentId = documentService.saveDocument(panDocument, "temp", "PAN");
            }
            if (hasBankDocument) {
                bankDocumentId = documentService.saveDocument(bankDocument, "temp", "BANK");
            }
            registrationRequest.setPanDocumentId(panDocumentId);
            registrationRequest.setBankDocumentId(bankDocumentId);

            Registration registration = registrationRequest.to();
            if (buyer) {
                // Only the hash is kept, until the account is created in masterDb.
                registration.setHashedPassword(PasswordUtil.hash(registrationRequest.getPassword()));
            }
            savedRegistration = requestService.saveRegistrationWithOtp(registration, registrationRequest.getPhoneNumber());
        } catch (RuntimeException e) {
            // Do not leave uploaded PDFs behind for a registration that was never created.
            documentService.deleteDocument(panDocumentId);
            documentService.deleteDocument(bankDocumentId);
            throw e;
        }

        // Update document references in MongoDB with the actual request ID
        String requestIdText = String.valueOf(savedRegistration.getRequestId());
        if (panDocumentId != null) {
            documentService.updateDocumentRequestId(panDocumentId, requestIdText);
        }
        if (bankDocumentId != null) {
            documentService.updateDocumentRequestId(bankDocumentId, requestIdText);
        }

        boolean otpSent;
        try {
            otpSent = otpService.sendOtp(savedRegistration.getRequestId());
        } catch (SdkException e) {
            log.error("AWS SNS rejected the OTP SMS for request {}", savedRegistration.getRequestId(), e);
            return new ResponseEntity<>(
                    RegistrationResponse.builder()
                            .requestId(savedRegistration.getRequestId())
                            .message("Request was saved, but AWS could not accept the OTP SMS. Please contact support.")
                            .build(),
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }

        RegistrationResponse response = RegistrationResponse.builder()
                .requestId(savedRegistration.getRequestId())
                .message(otpSent
                        ? "Request submitted successfully. OTP SMS submitted to AWS for delivery."
                        : "Request submitted successfully. SMS delivery is disabled, so the OTP is stored in the otp table of the pg1 database.")
                .build();

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestBody OtpVerificationRequest verificationRequest) {
        if (verificationRequest == null
                || verificationRequest.getRequestId() == null
                || verificationRequest.getOtp() == null
                || verificationRequest.getOtp().isBlank()) {
            return ResponseEntity.badRequest().body(body(false, "Request ID and OTP are required."));
        }

        Long requestId = verificationRequest.getRequestId();
        OtpService.OtpVerificationResult result = otpService.verifyOtp(requestId, verificationRequest.getOtp());

        if (!result.success()) {
            if (result.terminal()) {
                requestService.markRequestAsFailed(requestId);
            }
            return ResponseEntity.badRequest().body(body(false, result.message()));
        }

        Registration processed = requestService.processVerifiedRequest(requestId);

        // Only what the applicant needs - the full registration (bank account etc.) stays server side.
        Map<String, Object> response = body(true, "OTP verified successfully. Request has been processed.");
        response.put("requestId", processed.getRequestId());
        response.put("status", processed.getVerificationStatus());

        // Buyers have nothing for an admin to review, so their account is created right away.
        if (RegistrationRequest.BUYER_ROLE.equals(processed.getRole())) {
            String userId = buyerAccountService.activate(processed);
            response.put("status", VerificationStatus.APPROVED);
            response.put("userId", userId);
            response.put("message", "OTP verified. Your buyer account is ready.");
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/request/status/{panNumber}")
    public ResponseEntity<RequestStatusResponse> getRequestStatusByPan(@PathVariable String panNumber) {
        return requestService.getLatestRequestByPan(panNumber)
                .map(registration -> new ResponseEntity<>(
                        RequestStatusResponse.builder()
                                .requestId(registration.getRequestId())
                                .panNumber(registration.getPanNumber())
                                .status(registration.getVerificationStatus())
                                .remarks(registration.getRemarks())
                                .message("Request found.")
                                .build(),
                        HttpStatus.OK
                ))
                .orElseGet(() -> new ResponseEntity<>(
                        RequestStatusResponse.builder()
                                .panNumber(RequestService.normalizePan(panNumber))
                                .message("No request found for the given PAN.")
                                .build(),
                        HttpStatus.NOT_FOUND
                ));
    }

    private static ResponseEntity<RegistrationResponse> error(HttpStatus status, String message) {
        return new ResponseEntity<>(RegistrationResponse.builder().message(message).build(), status);
    }

    private static Map<String, Object> body(boolean success, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", success);
        body.put("message", message);
        return body;
    }
}
