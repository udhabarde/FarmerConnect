package com.example.farmersApp.services;

import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.models.ContactDetails;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.master.repositories.ContactDetailsRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserProfileServiceTest {

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private AddressRepository addressRepository;

    @Mock
    private ContactDetailsRepository contactDetailsRepository;

    @InjectMocks
    private UserProfileService userProfileService;

    @Test
    void returnsBuyerNameContactAndAddressByUserId() {
        AppUser buyer = AppUser.builder()
                .userId("482913").role(Roles.USER).fullName("Sneha Kulkarni").addressNumber("ADDR-1").build();
        when(appUserRepository.findById("482913")).thenReturn(Optional.of(buyer));
        when(addressRepository.findById("ADDR-1")).thenReturn(Optional.of(Address.builder()
                .addressNumber("ADDR-1").line1("4 Rose Apartments").state("Maharashtra").city("Pune").pincode("411001").build()));
        when(contactDetailsRepository.findById("482913")).thenReturn(Optional.of(ContactDetails.builder()
                .userId("482913").emailId("sneha@example.com").phoneNumber("9123456780").build()));

        var info = userProfileService.getUserInformationByUserId("482913").orElseThrow();

        assertEquals("Sneha Kulkarni", info.fullName());
        assertEquals("sneha@example.com", info.emailId());
        assertEquals("9123456780", info.phoneNumber());
        assertEquals("Pune", info.city());
        assertEquals("411001", info.pincode());
    }

    @Test
    void findsBuyerByEmailIgnoringCase() {
        when(contactDetailsRepository.findFirstByEmailIdIgnoreCase("Sneha@Example.com")).thenReturn(Optional.of(
                ContactDetails.builder().userId("482913").emailId("sneha@example.com").build()));
        when(appUserRepository.findById("482913")).thenReturn(Optional.of(
                AppUser.builder().userId("482913").role(Roles.USER).fullName("Sneha Kulkarni").build()));
        when(contactDetailsRepository.findById("482913")).thenReturn(Optional.of(
                ContactDetails.builder().userId("482913").emailId("sneha@example.com").build()));

        assertEquals("482913", userProfileService.getUserInformationByEmail("Sneha@Example.com").orElseThrow().userId());
    }

    @Test
    void farmersAndUnknownIdsHaveNoBuyerProfile() {
        when(appUserRepository.findById("111111")).thenReturn(Optional.of(
                AppUser.builder().userId("111111").role(Roles.FARMER).build()));
        when(appUserRepository.findById("999999")).thenReturn(Optional.empty());

        assertTrue(userProfileService.getUserInformationByUserId("111111").isEmpty());
        assertTrue(userProfileService.getUserInformationByUserId("999999").isEmpty());
        assertTrue(userProfileService.getUserInformationByEmail(" ").isEmpty());
    }
}
