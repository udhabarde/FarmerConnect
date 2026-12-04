package com.example.farmersApp.validation;

import com.example.farmersApp.dtos.RegistrationRequest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RegistrationValidatorTest {

    @Test
    void acceptsCompleteRequestAfterNormalizing() {
        RegistrationRequest request = validRequest();
        request.setPanNumber(" abcde1234f ");
        request.setIfscCode("sbin0001234");
        request.setEmailId("  Farmer@Example.com ");
        request.setRole(null);

        request.normalize();

        assertNull(RegistrationValidator.validate(request));
        assertEquals("ABCDE1234F", request.getPanNumber());
        assertEquals("SBIN0001234", request.getIfscCode());
        assertEquals("farmer@example.com", request.getEmailId());
        assertEquals("FARMER", request.getRole());
    }

    @Test
    void rejectsAdminRole() {
        RegistrationRequest request = validRequest();
        request.setRole("admin");
        request.normalize();

        assertEquals("Role must be FARMER, USER or DELIVERY.", RegistrationValidator.validate(request));
    }

    @Test
    void rejectsMalformedPan() {
        RegistrationRequest request = validRequest();
        request.setPanNumber("12345");
        request.normalize();

        assertTrue(RegistrationValidator.validate(request).contains("PAN"));
    }

    @Test
    void rejectsMalformedIfscPincodeAndAccountNumber() {
        RegistrationRequest badIfsc = validRequest();
        badIfsc.setIfscCode("SBIN1234567");
        badIfsc.normalize();
        assertTrue(RegistrationValidator.validate(badIfsc).contains("IFSC"));

        RegistrationRequest badPincode = validRequest();
        badPincode.setPincode("12ab");
        badPincode.normalize();
        assertTrue(RegistrationValidator.validate(badPincode).contains("Pincode"));

        RegistrationRequest badAccount = validRequest();
        badAccount.setAccountNumber("123");
        badAccount.normalize();
        assertTrue(RegistrationValidator.validate(badAccount).contains("Account number"));
    }

    @Test
    void requiresNamesAndEmail() {
        RegistrationRequest noName = validRequest();
        noName.setFirstName("  ");
        noName.normalize();
        assertTrue(RegistrationValidator.validate(noName).contains("First name"));

        RegistrationRequest badEmail = validRequest();
        badEmail.setEmailId("not-an-email");
        badEmail.normalize();
        assertTrue(RegistrationValidator.validate(badEmail).contains("email"));
    }

    @Test
    void buyerNeedsOnlyNamePhoneAndPassword() {
        RegistrationRequest buyer = RegistrationRequest.builder()
                .role("user")
                .firstName(" Sneha ")
                .lastName("Kulkarni")
                .phoneNumber("9123456780")
                .password("secret-pass")
                .build();

        buyer.normalize();

        assertNull(RegistrationValidator.validate(buyer));
        assertEquals("USER", buyer.getRole());
        assertEquals("Sneha", buyer.getFirstName());
    }

    @Test
    void buyerWithShortPasswordOrNoPhoneIsRejected() {
        RegistrationRequest shortPassword = RegistrationRequest.builder()
                .role("USER").firstName("Sneha").lastName("Kulkarni").phoneNumber("9123456780").password("short").build();
        shortPassword.normalize();
        assertTrue(RegistrationValidator.validate(shortPassword).contains("Password"));

        RegistrationRequest noPhone = RegistrationRequest.builder()
                .role("USER").firstName("Sneha").lastName("Kulkarni").password("secret-pass").build();
        noPhone.normalize();
        assertTrue(RegistrationValidator.validate(noPhone).contains("Phone"));
    }

    @Test
    void buyerDetailsBeyondNamePhoneAndPasswordAreDropped() {
        RegistrationRequest buyer = validRequest();
        buyer.setRole("USER");
        buyer.setPassword("secret-pass");

        buyer.normalize();

        assertNull(buyer.getPanNumber());
        assertNull(buyer.getAccountNumber());
        assertNull(buyer.getAdrcLine1());
        assertNull(buyer.getEmailId());
        assertNull(RegistrationValidator.validate(buyer));
    }

    @Test
    void passwordSentByAFarmerIsIgnored() {
        RegistrationRequest farmer = validRequest();
        farmer.setPassword("secret-pass");

        farmer.normalize();

        assertNull(farmer.getPassword());
    }

    private RegistrationRequest validRequest() {
        return RegistrationRequest.builder()
                .role("FARMER")
                .firstName("Asha")
                .lastName("Patil")
                .panNumber("ABCDE1234F")
                .adrcLine1("12 Mango Lane")
                .state("Maharashtra")
                .city("Pune")
                .pincode("411001")
                .phoneNumber("9876543210")
                .emailId("asha@example.com")
                .accountNumber("123456789012")
                .ifscCode("SBIN0001234")
                .build();
    }
}
