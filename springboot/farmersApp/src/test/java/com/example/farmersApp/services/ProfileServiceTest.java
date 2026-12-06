package com.example.farmersApp.services;

import com.example.farmersApp.dtos.ProfileAddressRequest;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private AddressRepository addressRepository;

    @InjectMocks
    private ProfileService profileService;

    @Test
    void updatesTheExistingAddressInPlace() {
        AppUser farmer = user(Roles.FARMER, "ADDR-1");
        Address address = Address.builder().addressNumber("ADDR-1").line1("Old road").city("Nashik").state("Maharashtra").pincode("422001").build();
        when(appUserRepository.findById("111111")).thenReturn(Optional.of(farmer));
        when(addressRepository.findById("ADDR-1")).thenReturn(Optional.of(address));

        profileService.updateAddress("111111", new ProfileAddressRequest(" 4 Rose Apartments ", " ", "Maharashtra", "Pune", "411001"));

        assertEquals("4 Rose Apartments", address.getLine1());
        assertEquals(null, address.getLine2());
        assertEquals("Pune", address.getCity());
        assertEquals("411001", address.getPincode());
        verify(addressRepository).save(address);
        verify(appUserRepository, never()).save(any());
    }

    @Test
    void givesAnAccountWithoutAnAddressANewOne() {
        AppUser buyer = user(Roles.USER, null);
        when(appUserRepository.findById("111111")).thenReturn(Optional.of(buyer));

        profileService.updateAddress("111111", new ProfileAddressRequest("4 Rose Apartments", null, "Maharashtra", "Pune", "411001"));

        assertTrue(buyer.getAddressNumber().startsWith("ADDR-"));
        verify(appUserRepository).save(buyer);
        verify(addressRepository).save(any(Address.class));
    }

    @Test
    void rejectsAnInvalidAddressWithoutSavingAnything() {
        when(appUserRepository.findById("111111")).thenReturn(Optional.of(user(Roles.DELIVERY, "ADDR-1")));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> profileService.updateAddress("111111", new ProfileAddressRequest("4 Rose", null, "Maharashtra", "Pune", "abc")));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(addressRepository, never()).save(any());
    }

    @Test
    void administratorsAndUnknownAccountsCannotEditAnAddress() {
        when(appUserRepository.findById("999999")).thenReturn(Optional.of(user(Roles.ADMIN, null)));
        when(appUserRepository.findById("000000")).thenReturn(Optional.empty());
        ProfileAddressRequest request = new ProfileAddressRequest("4 Rose", null, "Maharashtra", "Pune", "411001");

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> profileService.updateAddress("999999", request)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> profileService.updateAddress("000000", request)).getStatusCode());
    }

    private AppUser user(Roles role, String addressNumber) {
        return AppUser.builder().userId("111111").role(role).isActive(true).addressNumber(addressNumber).build();
    }
}
