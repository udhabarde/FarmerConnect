package com.example.farmersApp.services;

import com.example.farmersApp.dtos.ProfileAddressRequest;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.utils.PasswordUtil;
import com.example.farmersApp.validation.RegistrationValidator;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Lets a farmer, buyer or delivery partner change the address saved on their account. */
@Service
public class ProfileService {

    private final AppUserRepository appUserRepository;
    private final AddressRepository addressRepository;

    public ProfileService(AppUserRepository appUserRepository, AddressRepository addressRepository) {
        this.appUserRepository = appUserRepository;
        this.addressRepository = addressRepository;
    }

    /**
     * Saves the new address. An account that has no address yet gets one. Orders already placed keep the address
     * they were placed with, because an order stores its own copy.
     */
    @Transactional(transactionManager = "masterTransactionManager")
    public void updateAddress(String userId, ProfileAddressRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Address details are required.");
        }
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
        if (!user.isActive() || user.getRole() == Roles.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account has no address to edit.");
        }

        String line1 = clean(request.adrcLine1());
        String line2 = clean(request.adrcLine2());
        String state = clean(request.state());
        String city = clean(request.city());
        String pincode = clean(request.pincode());
        String problem = RegistrationValidator.validateAddress(line1, line2, state, city, pincode);
        if (problem != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, problem);
        }

        Address address = user.getAddressNumber() == null
                ? null
                : addressRepository.findById(user.getAddressNumber()).orElse(null);
        if (address == null) {
            address = Address.builder().addressNumber(PasswordUtil.generateRefId("ADDR-")).build();
            user.setAddressNumber(address.getAddressNumber());
            appUserRepository.save(user);
        }
        address.setLine1(line1);
        address.setLine2(line2);
        address.setState(state);
        address.setCity(city);
        address.setPincode(pincode);
        addressRepository.save(address);
    }

    private static String clean(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
