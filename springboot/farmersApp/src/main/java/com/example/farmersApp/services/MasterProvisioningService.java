package com.example.farmersApp.services;

import com.example.farmersApp.enums.MasterRegStatus;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.*;
import com.example.farmersApp.master.repositories.*;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.utils.PasswordUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

@Service
public class MasterProvisioningService {

    private final AddressRepository addressRepository;
    private final DmsDocumentRepository dmsDocumentRepository;
    private final BankDetailsRepository bankDetailsRepository;
    private final ContactDetailsRepository contactDetailsRepository;
    private final AppUserRepository appUserRepository;
    private final MasterRegistrationRepository masterRegistrationRepository;
    private final UserCredentialsRepository userCredentialsRepository;

    public MasterProvisioningService(AddressRepository addressRepository,
                                     DmsDocumentRepository dmsDocumentRepository,
                                     BankDetailsRepository bankDetailsRepository,
                                     ContactDetailsRepository contactDetailsRepository,
                                     AppUserRepository appUserRepository,
                                     MasterRegistrationRepository masterRegistrationRepository,
                                     UserCredentialsRepository userCredentialsRepository) {
        this.addressRepository = addressRepository;
        this.dmsDocumentRepository = dmsDocumentRepository;
        this.bankDetailsRepository = bankDetailsRepository;
        this.contactDetailsRepository = contactDetailsRepository;
        this.appUserRepository = appUserRepository;
        this.masterRegistrationRepository = masterRegistrationRepository;
        this.userCredentialsRepository = userCredentialsRepository;
    }

    /** plainPassword is null when the person chose their own password (buyers). */
    public record ProvisionResult(String userId, String plainPassword) {
    }

    @Transactional(transactionManager = "masterTransactionManager")
    public ProvisionResult provisionApprovedUser(Registration registration) {
        String requestId = String.valueOf(registration.getRequestId());

        if (masterRegistrationRepository.existsById(requestId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Request already provisioned in master DB: " + requestId);
        }

        String userId = PasswordUtil.generateSixDigitUserId(userCredentialsRepository::existsById);

        // Buyers chose their password while registering (only its hash was kept). Everyone else gets a temporary
        // one that the admin hands over.
        String plainPassword = null;
        String hashedPassword = registration.getHashedPassword();
        if (hashedPassword == null) {
            plainPassword = PasswordUtil.generateRandomPassword(10);
            hashedPassword = PasswordUtil.hash(plainPassword);
        }

        // Only create the rows the registration has data for. A buyer has an address but no documents or bank details.
        String addressNumber = null;
        if (hasText(registration.getAdrcLine1())) {
            addressNumber = PasswordUtil.generateRefId("ADDR-");
            addressRepository.save(Address.builder()
                    .addressNumber(addressNumber)
                    .line1(registration.getAdrcLine1())
                    .line2(registration.getAdrcLine2())
                    .state(registration.getState())
                    .city(registration.getCity())
                    .pincode(registration.getPincode())
                    .build());
        }

        // Document paths stored as MongoDB document IDs
        String documentNumber = null;
        if (hasText(registration.getPanDocumentId()) || hasText(registration.getBankDocumentId())) {
            documentNumber = PasswordUtil.generateRefId("DOC-");
            dmsDocumentRepository.save(DmsDocument.builder()
                    .documentNumber(documentNumber)
                    .panDoc(registration.getPanDocumentId())
                    .bankDoc(registration.getBankDocumentId())
                    .build());
        }

        String bankNumber = null;
        if (hasText(registration.getAccountNumber())) {
            bankNumber = PasswordUtil.generateRefId("BANK-");
            bankDetailsRepository.save(BankDetails.builder()
                    .bankNumber(bankNumber)
                    .accountNumber(registration.getAccountNumber())
                    .ifscCode(registration.getIfscCode())
                    .bankDoc(registration.getBankDocumentId())
                    .build());
        }

        Roles role = parseRole(registration.getRole());

        appUserRepository.save(AppUser.builder()
                .userId(userId)
                .role(role)
                .panNumber(registration.getPanNumber())
                .fullName(role == Roles.USER ? fullName(registration) : null)
                .hashedPassword(hashedPassword)
                .documentNumber(documentNumber)
                .addressNumber(addressNumber)
                .bankNumber(bankNumber)
                .isActive(true)
                .build());

        contactDetailsRepository.save(ContactDetails.builder()
                .userId(userId)
                .emailId(registration.getEmailId())
                .phoneNumber(registration.getPhoneNumber())
                .build());

        masterRegistrationRepository.save(MasterRegistration.builder()
                .requestId(requestId)
                .role(role)
                .status(MasterRegStatus.A)
                .userId(userId)
                .documentNumber(documentNumber)
                .addressNumber(addressNumber)
                .build());

        userCredentialsRepository.save(UserCredentials.builder()
                .userId(userId)
                .password(hashedPassword)
                .role(role)
                .isActive(true)
                .build());

        return new ProvisionResult(userId, plainPassword);
    }

    private static String fullName(Registration registration) {
        String name = ((registration.getFirstName() == null ? "" : registration.getFirstName().trim()) + " "
                + (registration.getLastName() == null ? "" : registration.getLastName().trim())).trim();
        return name.isEmpty() ? null : name;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    /** Registration only ever creates FARMER / USER / DELIVERY accounts; anything else falls back to FARMER. */
    private Roles parseRole(String role) {
        if (role == null || role.isBlank()) {
            return Roles.FARMER;
        }
        try {
            Roles parsed = Roles.valueOf(role.trim().toUpperCase(Locale.ROOT));
            return parsed == Roles.ADMIN ? Roles.FARMER : parsed;
        } catch (IllegalArgumentException ex) {
            return Roles.FARMER;
        }
    }
}
