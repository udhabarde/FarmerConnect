package com.example.farmersApp.dtos;

import com.example.farmersApp.models.Registration;
import lombok.*;

import java.util.Locale;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class RegistrationRequest {

    private String role;  // FARMER, USER or DELIVERY

    private String firstName;
    private String lastName;

    private String panNumber;
    private String panDocumentId; // set by the server, never trusted from the client

    // address data
    private String adrcLine1;
    private String adrcLine2;
    private String state;
    private String city;
    private String pincode;

    // Contact info
    private String phoneNumber;
    private String emailId;

    // Bank details
    private String accountNumber;
    private String ifscCode;
    private String bankDocumentId; // set by the server, never trusted from the client

    /** Trims text fields and puts PAN / IFSC / role / email in their canonical form. */
    public void normalize() {
        role = role == null || role.isBlank() ? "FARMER" : role.trim().toUpperCase(Locale.ROOT);
        firstName = clean(firstName);
        lastName = clean(lastName);
        panNumber = upper(panNumber);
        adrcLine1 = clean(adrcLine1);
        adrcLine2 = clean(adrcLine2);
        state = clean(state);
        city = clean(city);
        pincode = clean(pincode);
        phoneNumber = clean(phoneNumber);
        emailId = emailId == null ? null : emailId.trim().toLowerCase(Locale.ROOT);
        accountNumber = clean(accountNumber);
        ifscCode = upper(ifscCode);
    }

    public Registration to() {
        return Registration.builder()
                .role(this.role)
                .firstName(this.firstName)
                .lastName(this.lastName)
                .panNumber(this.panNumber)
                .panDocumentId(this.panDocumentId)
                .adrcLine1(this.adrcLine1)
                .adrcLine2(this.adrcLine2)
                .state(this.state)
                .city(this.city)
                .pincode(this.pincode)
                .phoneNumber(this.phoneNumber)
                .emailId(this.emailId)
                .accountNumber(this.accountNumber)
                .ifscCode(this.ifscCode)
                .bankDocumentId(this.bankDocumentId)
                .build();
    }

    private static String clean(String value) {
        return value == null ? null : value.trim();
    }

    private static String upper(String value) {
        return value == null ? null : value.trim().toUpperCase(Locale.ROOT);
    }
}
