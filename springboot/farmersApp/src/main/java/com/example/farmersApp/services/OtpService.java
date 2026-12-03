package com.example.farmersApp.services;

import com.example.farmersApp.enums.OtpStatus;
import com.example.farmersApp.models.Otp;
import com.example.farmersApp.repositories.OtpRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class OtpService {

    private static final SecureRandom secureRandom = new SecureRandom();
    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int MAX_ATTEMPTS = 5;

    private final OtpRepository otpRepository;
    private final OtpSmsService otpSmsService;

    public OtpService(OtpRepository otpRepository, OtpSmsService otpSmsService) {
        this.otpRepository = otpRepository;
        this.otpSmsService = otpSmsService;
    }

    public String generateOtp() {
        int otp = 1000 + secureRandom.nextInt(9000);
        return String.valueOf(otp);
    }

    public Otp saveOtp(Long requestId, String phoneNumber, String otp) {
        LocalDateTime now = LocalDateTime.now();
        Otp otpRecord = Otp.builder()
                .requestId(requestId)
                .phoneNumber(phoneNumber)
                .otp(otp)
                .createdAt(now)
                .expiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES))
                .attempts(0)
                .verified(false)
                .status(OtpStatus.PENDING)
                .build();
        return otpRepository.save(otpRecord);
    }

    public boolean isPhoneNumberValidForSms(String phoneNumber) {
        return otpSmsService.isPhoneNumberValid(phoneNumber);
    }

    public boolean sendOtp(Long requestId) {
        Otp otpRecord = findRecord(requestId);
        return otpSmsService.sendOtp(otpRecord.getPhoneNumber(), otpRecord.getOtp());
    }

    public OtpVerificationResult verifyOtp(Long requestId, String enteredOtp) {
        Otp otpRecord = findRecord(requestId);

        if (otpRecord.isVerified() || otpRecord.getStatus() == OtpStatus.VERIFIED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This request has already been verified. Duplicate verification is not allowed.");
        }

        if (LocalDateTime.now().isAfter(otpRecord.getExpiresAt())) {
            otpRecord.setStatus(OtpStatus.EXPIRED);
            otpRepository.save(otpRecord);
            return new OtpVerificationResult(false,
                    "OTP has expired. Please submit a new registration.", true);
        }

        if (otpRecord.getAttempts() >= MAX_ATTEMPTS) {
            otpRecord.setStatus(OtpStatus.FAILED);
            otpRepository.save(otpRecord);
            return new OtpVerificationResult(false,
                    "Maximum number of attempts exceeded. Please submit a new registration.", true);
        }

        if (enteredOtp == null || !otpRecord.getOtp().equals(enteredOtp.trim())) {
            otpRecord.setAttempts(otpRecord.getAttempts() + 1);
            int remainingAttempts = MAX_ATTEMPTS - otpRecord.getAttempts();
            if (remainingAttempts <= 0) {
                otpRecord.setStatus(OtpStatus.FAILED);
                otpRepository.save(otpRecord);
                return new OtpVerificationResult(false,
                        "Invalid OTP. Maximum number of attempts exceeded. Please submit a new registration.", true);
            }
            otpRepository.save(otpRecord);
            return new OtpVerificationResult(false,
                    "Invalid OTP. " + remainingAttempts + " attempts remaining.", false);
        }

        otpRecord.setVerified(true);
        otpRecord.setStatus(OtpStatus.VERIFIED);
        otpRepository.save(otpRecord);
        return new OtpVerificationResult(true, "OTP verified successfully.", false);
    }

    public boolean isVerified(Long requestId) {
        return otpRepository.findByRequestId(requestId)
                .map(otp -> otp.isVerified() || otp.getStatus() == OtpStatus.VERIFIED)
                .orElse(false);
    }

    private Otp findRecord(Long requestId) {
        return otpRepository.findByRequestId(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No OTP record found for request ID: " + requestId));
    }

    /**
     * @param terminal true when this request can no longer be verified (expired or too many wrong
     *                 attempts), so the caller should mark the registration as FAILED.
     */
    public record OtpVerificationResult(boolean success, String message, boolean terminal) {
    }
}
