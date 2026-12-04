package com.example.farmersApp.models;

import com.example.farmersApp.enums.VerificationStatus;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "registration")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Registration {

    // The column keeps its original name ("reques_id") so databases created by
    // earlier versions of the project keep working; only the Java name was fixed.
    @Id
    @Column(name = "reques_id", nullable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long requestId;

    private String role;  // FARMER, USER or DELIVERY

    private String firstName;
    private String lastName;

    private String panNumber;
    private String panDocumentId; // MongoDB document ID for PAN PDF

    // address data
    private String adrcLine1;
    private String adrcLine2;
    private String state;
    private String city;
    private String pincode;

    // Contact info
    private String phoneNumber;

    // Not unique at DB level: a rejected / failed request must not stop the same
    // person from registering again. Duplicates among active requests are
    // rejected in RequestService instead.
    private String emailId;

    // Bank details
    private String accountNumber;
    private String ifscCode;
    private String bankDocumentId; // MongoDB document ID for bank PDF

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @Column(length = 1000)
    private String remarks;

    // Only set for buyers, who choose their own password while registering. It is the PBKDF2 hash, kept until
    // the account is created in masterDb, and never returned by the API.
    @JsonIgnore
    @Column(name = "hashed_password")
    private String hashedPassword;

}
