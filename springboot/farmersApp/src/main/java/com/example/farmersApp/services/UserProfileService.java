package com.example.farmersApp.services;

import com.example.farmersApp.dtos.UserInformationResponse;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.models.ContactDetails;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.master.repositories.ContactDetailsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/** Buyer (USER) account details: name, contact and address. */
@Service
public class UserProfileService {

    private final AppUserRepository appUserRepository;
    private final AddressRepository addressRepository;
    private final ContactDetailsRepository contactDetailsRepository;

    public UserProfileService(AppUserRepository appUserRepository,
                              AddressRepository addressRepository,
                              ContactDetailsRepository contactDetailsRepository) {
        this.appUserRepository = appUserRepository;
        this.addressRepository = addressRepository;
        this.contactDetailsRepository = contactDetailsRepository;
    }

    @Transactional(readOnly = true, transactionManager = "masterTransactionManager")
    public Optional<UserInformationResponse> getUserInformationByUserId(String userId) {
        if (userId == null || userId.isBlank()) {
            return Optional.empty();
        }
        AppUser user = appUserRepository.findById(userId.trim()).orElse(null);
        if (user == null || user.getRole() != Roles.USER) {
            return Optional.empty();
        }

        Address address = user.getAddressNumber() == null
                ? null
                : addressRepository.findById(user.getAddressNumber()).orElse(null);
        ContactDetails contact = contactDetailsRepository.findById(user.getUserId()).orElse(null);
        return Optional.of(new UserInformationResponse(
                user.getUserId(),
                user.getRole(),
                user.getFullName(),
                contact == null ? null : contact.getEmailId(),
                contact == null ? null : contact.getPhoneNumber(),
                user.getAddressNumber(),
                address == null ? null : address.getLine1(),
                address == null ? null : address.getLine2(),
                address == null ? null : address.getState(),
                address == null ? null : address.getCity(),
                address == null ? null : address.getPincode()));
    }

    @Transactional(readOnly = true, transactionManager = "masterTransactionManager")
    public Optional<UserInformationResponse> getUserInformationByEmail(String emailId) {
        if (emailId == null || emailId.isBlank()) {
            return Optional.empty();
        }
        return contactDetailsRepository.findFirstByEmailIdIgnoreCase(emailId.trim())
                .flatMap(contact -> getUserInformationByUserId(contact.getUserId()));
    }
}
