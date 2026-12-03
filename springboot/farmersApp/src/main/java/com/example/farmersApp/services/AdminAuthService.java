package com.example.farmersApp.services;

import com.example.farmersApp.dtos.AdminLoginRequest;
import com.example.farmersApp.dtos.AdminLoginResponse;
import com.example.farmersApp.dtos.FarmerProfileResponse;
import com.example.farmersApp.dtos.PasswordChangeResponse;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.models.ContactDetails;
import com.example.farmersApp.master.models.UserCredentials;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.master.repositories.ContactDetailsRepository;
import com.example.farmersApp.master.repositories.UserCredentialsRepository;
import com.example.farmersApp.utils.PasswordUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class AdminAuthService {

    static final int MIN_PASSWORD_LENGTH = 8;

    private final UserCredentialsRepository userCredentialsRepository;
    private final AppUserRepository appUserRepository;
    private final AdminSessionService adminSessionService;
    private final ContactDetailsRepository contactDetailsRepository;
    private final AddressRepository addressRepository;

    public AdminAuthService(UserCredentialsRepository userCredentialsRepository,
                            AppUserRepository appUserRepository,
                            AdminSessionService adminSessionService,
                            ContactDetailsRepository contactDetailsRepository,
                            AddressRepository addressRepository) {
        this.userCredentialsRepository = userCredentialsRepository;
        this.appUserRepository = appUserRepository;
        this.adminSessionService = adminSessionService;
        this.contactDetailsRepository = contactDetailsRepository;
        this.addressRepository = addressRepository;
    }

    @Transactional(transactionManager = "masterTransactionManager")
    public AdminLoginResponse login(AdminLoginRequest request) {
        if (request == null) {
            return invalidCredentialsResponse();
        }
        return login(request.getUsername(), request.getPassword());
    }

    @Transactional(transactionManager = "masterTransactionManager")
    public AdminLoginResponse login(String userId, String password) {
        if (userId == null || password == null || userId.isBlank() || password.isEmpty()) {
            return AdminLoginResponse.builder()
                    .success(false)
                    .message("User ID and password are required.")
                    .build();
        }

        UserCredentials credentials = userCredentialsRepository.findById(userId.trim())
                .orElse(null);

        if (credentials == null
                || !credentials.isActive()
                || !PasswordUtil.matches(password, credentials.getPassword())) {
            return invalidCredentialsResponse();
        }

        if (PasswordUtil.needsRehash(credentials.getPassword())) {
            String upgradedHash = PasswordUtil.hash(password);
            credentials.setPassword(upgradedHash);
            userCredentialsRepository.save(credentials);
            AppUser appUser = appUserRepository.findById(credentials.getUserId()).orElse(null);
            if (appUser != null) {
                appUser.setHashedPassword(upgradedHash);
                appUserRepository.save(appUser);
            }
        }

        String token = adminSessionService.createSession(credentials.getUserId(), credentials.getRole());
        return AdminLoginResponse.builder()
                .success(true)
                .message("Login successful.")
                .token(token)
                .userId(credentials.getUserId())
                .role(credentials.getRole().name())
                .build();
    }

    @Transactional(transactionManager = "masterTransactionManager", readOnly = true)
    public Optional<FarmerProfileResponse> getFarmerProfile(String userId) {
        return appUserRepository.findById(userId).map(user -> {
            ContactDetails contact = contactDetailsRepository.findById(userId).orElse(null);
            Address address = user.getAddressNumber() == null
                    ? null
                    : addressRepository.findById(user.getAddressNumber()).orElse(null);

            return new FarmerProfileResponse(
                    user.getUserId(),
                    user.getRole().name(),
                    user.getPanNumber(),
                    contact == null ? null : contact.getEmailId(),
                    contact == null ? null : contact.getPhoneNumber(),
                    address == null ? null : address.getLine1(),
                    address == null ? null : address.getLine2(),
                    address == null ? null : address.getState(),
                    address == null ? null : address.getCity(),
                    address == null ? null : address.getPincode());
        });
    }

    @Transactional(transactionManager = "masterTransactionManager")
    public PasswordChangeResponse changePassword(String userId, String currentPassword, String newPassword) {
        if (currentPassword == null || currentPassword.isEmpty() || newPassword == null || newPassword.isEmpty()) {
            return new PasswordChangeResponse(false, "Current and new passwords are required.");
        }
        if (newPassword.length() < MIN_PASSWORD_LENGTH) {
            return new PasswordChangeResponse(false,
                    "New password must be at least " + MIN_PASSWORD_LENGTH + " characters long.");
        }
        if (newPassword.equals(currentPassword)) {
            return new PasswordChangeResponse(false, "New password must be different from the current password.");
        }

        UserCredentials credentials = userCredentialsRepository.findById(userId).orElse(null);
        if (credentials == null
                || !credentials.isActive()
                || !PasswordUtil.matches(currentPassword, credentials.getPassword())) {
            return new PasswordChangeResponse(false, "Current password is incorrect.");
        }

        String newHash = PasswordUtil.hash(newPassword);
        credentials.setPassword(newHash);
        userCredentialsRepository.save(credentials);

        AppUser appUser = appUserRepository.findById(userId).orElse(null);
        if (appUser != null) {
            appUser.setHashedPassword(newHash);
            appUserRepository.save(appUser);
        }
        return new PasswordChangeResponse(true, "Password changed successfully.");
    }

    private AdminLoginResponse invalidCredentialsResponse() {
        return AdminLoginResponse.builder()
                .success(false)
                .message("Invalid credentials.")
                .build();
    }
}
