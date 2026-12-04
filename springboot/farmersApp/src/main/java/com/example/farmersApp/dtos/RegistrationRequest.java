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

    public static final String BUYER_ROLE = "USER";

    private String role;  // FARMER, USER (buyer) or DELIVERY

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

    // Buyers choose their own password. Everyone else gets a temporary one when the admin approves.
    private String password;

    /** Buyers register with just a name, phone number and password. */
    public boolean registersAsBuyer() {
        return BUYER_ROLE.equals(role);
    }

    /**
     * Trims text fields and puts PAN / IFSC / role / email in their canonical form. For a buyer it also drops
     * everything except name, phone and password, so extra data sent by a client is never stored; for everyone
     * else a password sent by the client is ignored.
     */
    public void normalize() {
        role = role == null || role.isBlank() ? "FARMER" : role.trim().toUpperCase(Locale.ROOT);
        firstName = clean(firstName);
        lastName = clean(lastName);
        phoneNumber = clean(phoneNumber);

        if (registersAsBuyer()) {
            panNumber = null;
            adrcLine1 = null;
            adrcLine2 = null;
            state = null;
            city = null;
            pincode = null;
            emailId = null;
            accountNumber = null;
            ifscCode = null;
            return;
        }

        password = null;
        panNumber = upper(panNumber);
        adrcLine1 = clean(adrcLine1);
        adrcLine2 = clean(adrcLine2);
        state = clean(state);
        city = clean(city);
        pincode = clean(pincode);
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
