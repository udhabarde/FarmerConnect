package com.example.farmersApp.dtos;

/** The address a logged-in user wants to save on their account. */
public record ProfileAddressRequest(
        String adrcLine1,
        String adrcLine2,
        String state,
        String city,
        String pincode) {
}
